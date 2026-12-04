import {allocation,packUniform,FLOATS,validateState} from './model.js';
import {RAY_WGSL,POST_WGSL} from './shaders.js';

async function checkedShader(device,label,code){
  const module=device.createShaderModule({label,code});
  const info=await module.getCompilationInfo();
  const errors=info.messages.filter(m=>m.type==='error');
  if(errors.length)throw new Error(label+': '+errors.map(m=>m.lineNum+':'+m.linePos+' '+m.message).join('\n'));
  return module;
}
const now=()=>performance.now();

export class SpectralRenderer {
  constructor(canvas,device,context,format,report){
    this.canvas=canvas;this.device=device;this.context=context;this.format=format;this.report=report;
    this.target=null;this.targetSize='';this.busy=false;this.closed=false;this.errors=[];this.samples=[];this.frameCount=0;this.allocations=0;
    this.onError=e=>{this.errors.push(e.error?.message||String(e));this.report('GPU validation error: '+this.errors.at(-1));this.closed=true;};
    device.addEventListener('uncapturederror',this.onError);
    device.lost.then(info=>{this.closed=true;if(!this.disposed)this.report('GPU device lost: '+info.message);});
  }
  static async create(canvas,report=console.error){
    if(!navigator.gpu)throw new Error('Native WebGPU unavailable on this origin/browser.');
    const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
    if(!adapter)throw new Error('No usable WebGPU adapter.');
    const device=await adapter.requestDevice({requiredFeatures:adapter.features.has('timestamp-query')?['timestamp-query']:[]});
    const context=canvas.getContext('webgpu');
    if(!context){device.destroy();throw new Error('Cannot acquire WebGPU canvas context.');}
    const r=new SpectralRenderer(canvas,device,context,navigator.gpu.getPreferredCanvasFormat(),report);
    r.adapterInfo={vendor:adapter.info?.vendor,architecture:adapter.info?.architecture,device:adapter.info?.device,description:adapter.info?.description,isFallbackAdapter:adapter.info?.isFallbackAdapter??adapter.isFallbackAdapter??null};
    try{await r.init();return r;}catch(e){r.dispose();throw e;}
  }
  async init(){
    const d=this.device;
    d.pushErrorScope('validation');
    try{
      this.uniform=d.createBuffer({label:'V5 448-byte scene',size:FLOATS*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
      this.rayLayout=d.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:'uniform',minBindingSize:FLOATS*4}}]});
      this.postLayout=d.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:'uniform',minBindingSize:FLOATS*4}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'unfilterable-float'}}]});
      const ray=await checkedShader(d,'Spectral volume transport',RAY_WGSL),post=await checkedShader(d,'Ordered compositor',POST_WGSL);
      const make=(label,module,entry,format,layout)=>d.createRenderPipelineAsync({label,layout:d.createPipelineLayout({bindGroupLayouts:[layout]}),vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:entry,targets:[{format}]},primitive:{topology:'triangle-list'}});
      this.ray=await make('V5 volume ray',ray,'ray_main','rgba16float',this.rayLayout);
      this.post=await make('V5 composite',post,'post_main',this.format,this.postLayout);
      this.rayBind=d.createBindGroup({layout:this.rayLayout,entries:[{binding:0,resource:{buffer:this.uniform}}]});
      this.context.configure({device:d,format:this.format,alphaMode:'opaque'});
      this.timestampSupported=d.features.has('timestamp-query');
      if(this.timestampSupported){
        this.query=d.createQuerySet({type:'timestamp',count:4});
        this.queryResolve=d.createBuffer({size:32,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});
        this.queryRead=d.createBuffer({size:32,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
      }
    }finally{
      const error=await d.popErrorScope();if(error)throw new Error(error.message);
    }
  }
  ensure(state){
    const rect=this.fixedExtent||this.canvas.getBoundingClientRect();
    const a=allocation(Math.max(1,rect.width),Math.max(1,rect.height),this.fixedExtent?1:Math.max(1,window.devicePixelRatio||1),state.scale,this.device.limits.maxTextureDimension2D);
    const key=a.width+'x'+a.height;
    if(key!==this.targetSize){
      // draw() owns a single completed submission; no in-flight texture is retired.
      this.target?.destroy();
      this.canvas.width=a.width;this.canvas.height=a.height;
      this.target=this.device.createTexture({label:'V5 HDR radiance / depth moment',size:[a.width,a.height],format:'rgba16float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});
      this.targetView=this.target.createView();
      this.postBind=this.device.createBindGroup({layout:this.postLayout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.targetView}]});
      this.targetSize=key;this.allocations++;
    }
    this.plan=a;
  }
  async draw(state,fieldTime,effectTime){
    if(this.closed||this.busy)return false;
    this.busy=true;
    const start=now();
    try{
      const s=validateState(state);
      this.ensure(s);
      this.device.queue.writeBuffer(this.uniform,0,packUniform(s,this.plan.width,this.plan.height,fieldTime,effectTime));
      const enc=this.device.createCommandEncoder({label:'Spectral worlds frame'});
      const measure=!!this.query&&this.frameCount%4===0;
      const render=(label,view,pipeline,bind,slot)=>{
        const timestampWrites=measure?{querySet:this.query,beginningOfPassWriteIndex:slot,endOfPassWriteIndex:slot+1}:null;
        const p=enc.beginRenderPass({label,colorAttachments:[{view,loadOp:'clear',storeOp:'store',clearValue:{r:0,g:0,b:0,a:0}}],...(timestampWrites?{timestampWrites}:{})});
        p.setPipeline(pipeline);p.setBindGroup(0,bind);p.draw(3);p.end();
      };
      render('Analytic multivolume integration',this.targetView,this.ray,this.rayBind,0);
      render('Ordered optical compositor',this.context.getCurrentTexture().createView(),this.post,this.postBind,2);
      if(measure){enc.resolveQuerySet(this.query,0,4,this.queryResolve,0);enc.copyBufferToBuffer(this.queryResolve,0,this.queryRead,0,32);}
      const encoded=now();
      this.device.queue.submit([enc.finish()]);
      await this.device.queue.onSubmittedWorkDone();
      if(this.closed)return false;
      this.frameCount++;
      const completion=now()-start;
      let rayGpuMs=null,postGpuMs=null;
      if(measure){
        await this.queryRead.mapAsync(GPUMapMode.READ);
        try{const q=new BigUint64Array(this.queryRead.getMappedRange());if(q[1]>=q[0]&&q[3]>=q[2]){rayGpuMs=Number(q[1]-q[0])/1e6;postGpuMs=Number(q[3]-q[2])/1e6;}}finally{this.queryRead.unmap();}
      }
      this.samples.push({cpuEncode:encoded-start,completion,rayGpuMs,postGpuMs});
      if(this.samples.length>180)this.samples.shift();
      return true;
    }catch(e){this.report('Render stopped: '+e.message);this.closed=true;throw e;}
    finally{this.busy=false;}
  }
  metrics(){
    const quant=(key,q)=>{const s=this.samples.map(x=>x[key]).filter(Number.isFinite).sort((a,b)=>a-b);return s.length?s[Math.ceil(s.length*q)-1]:null;};
    return {frameCount:this.frameCount,sampleCount:this.samples.length,cpuEncodeP50:quant('cpuEncode',.5),completionP50:quant('completion',.5),completionP95:quant('completion',.95),completionP99:quant('completion',.99),timestampSupported:this.timestampSupported,timestampSamples:this.samples.filter(x=>Number.isFinite(x.rayGpuMs)).length,rayGpuP50:quant('rayGpuMs',.5),rayGpuP95:quant('rayGpuMs',.95),postGpuP50:quant('postGpuMs',.5),estimatedTextureBytes:this.plan?.bytes??0,textureAllocations:this.allocations,requested:[this.plan?.requestedWidth??0,this.plan?.requestedHeight??0],effective:[this.plan?.width??0,this.plan?.height??0],inFlight:this.busy?1:0,errors:[...this.errors]};
  }
  async readHDR(){
    if(this.closed||this.busy||!this.target)throw new Error('Readback requires idle live renderer with completed frame.');
    this.busy=true;
    const {width,height}=this.plan;
    const pitch=Math.ceil(width*8/256)*256;
    let buffer;
    try{
      buffer=this.device.createBuffer({size:pitch*height,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
      const enc=this.device.createCommandEncoder();
      enc.copyTextureToBuffer({texture:this.target},{buffer,bytesPerRow:pitch,rowsPerImage:height},[width,height]);
      this.device.queue.submit([enc.finish()]);
      await buffer.mapAsync(GPUMapMode.READ);
      const raw=new Uint8Array(buffer.getMappedRange()),out=new Uint8Array(width*height*8);
      for(let y=0;y<height;y++)out.set(raw.subarray(y*pitch,y*pitch+width*8),y*width*8);
      buffer.unmap();
      return {width,height,bytes:out};
    }finally{buffer?.destroy();this.busy=false;}
  }
  dispose(){
    if(this.disposed)return;
    this.disposed=true;this.closed=true;
    this.device.removeEventListener('uncapturederror',this.onError);
    this.context.unconfigure();
    this.target?.destroy();this.uniform?.destroy();this.query?.destroy();this.queryResolve?.destroy();this.queryRead?.destroy();this.device.destroy();
  }
}
