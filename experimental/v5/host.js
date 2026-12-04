import {KineticCompositorGPU} from '../../src/render/kinetic/compositor.js';
import {TemporalFieldGPU} from '../../src/render/kinetic/temporal.js';
import {KINETIC_UNIFORM_BYTES} from '../../src/render/kinetic/common.js';
import {safePipeline,texture,renderPass} from '../../src/render/kinetic/gpu-utils.js';
import {defaultState,validateState,packUniform,FLOATS,GALLERY,FIELD_NAMES} from './model.js';
import {RAY_WGSL} from './shaders.js';
import {blendScene} from './performance.js';

function replaceExact(source,from,to){
  if(source.split(from).length!==2)throw Error('V5 host shader anchor mismatch: '+from.slice(0,70));
  return source.replace(from,to);
}
export function hostShader(){
  let code=RAY_WGSL;
  code=replaceExact(code,'@vertex fn vs(', '@vertex fn quad(');
  code=replaceExact(code,'@group(0) @binding(0) var<uniform> u: Params;',
    '@group(0) @binding(0) var<uniform> u: Params;\n@group(0) @binding(1) var sceneDepth: texture_2d<f32>;\n@group(0) @binding(2) var sceneHDR: texture_2d<f32>;\n@group(0) @binding(3) var sceneNormal: texture_2d<f32>;\n@group(0) @binding(4) var spectralLUT: texture_2d<f32>;');
  code=replaceExact(code,'let ndc=vec2<f32>(pixel.x/u.viewport.x*2.0-1.0,1.0-pixel.y/u.viewport.y*2.0);',
    'let uv=(pixel.xy-u.reserved.xy)/u.viewport.xy;\n  let ndc=vec2<f32>(uv.x*2.0-1.0,1.0-uv.y*2.0);\n  let coord=vec2<i32>(pixel.xy);\n  var scene=textureLoad(sceneHDR,coord,0);\n  let opaqueDepth=textureLoad(sceneDepth,coord,0).r/max(u.reserved.z,0.001);');
  code=replaceExact(code,'let ro=u.originFar.xyz;',
    'let surface=textureLoad(sceneNormal,coord,0);\n  if(u.effects.w>0.0&&length(surface.xyz)>0.5){let fresnel=1.0-clamp(abs(dot(normalize(surface.xyz),rd)),0.0,1.0);let film=0.5+0.5*cos(vec3<f32>(12.0*fresnel+u.viewport.z*0.3)+vec3<f32>(0.0,2.094395,4.18879));let lut=textureLoad(spectralLUT,vec2<i32>(i32(clamp(fresnel*255.0,0.0,255.0)),0),0).rgb;let color=mix(film,lut,0.5);scene=vec4<f32>(scene.rgb*mix(vec3<f32>(1.0),color*1.7,u.effects.w),scene.a);}\n  let ro=u.originFar.xyz;');
  code=replaceExact(code,'hit[j]=intersect_box(ro,rd,u.volumes[j]);',
    'hit[j]=intersect_box(ro,rd,u.volumes[j]);\n    hit[j].y=min(hit[j].y,opaqueDepth);');
  code=replaceExact(code,'return vec4<f32>(background(rd),0.0);','return scene;');
  code=replaceExact(code,'let hdr=light+trans*background(rd);',
    'let depthMask=smoothstep(0.0,0.015,depthWeight);\n  let n=textureLoad(sceneNormal,coord,0);\n  let normalMask=clamp(abs(n.y),0.0,1.0);\n  let mask=mix(1.0,normalMask,u.effects.z);\n  let phaseColor=vec3<f32>(1.0)+0.32*cos(vec3<f32>(depthMoment/max(depthWeight,0.000001)*0.55+u.viewport.z*0.55)+vec3<f32>(0.0,2.094395,4.18879));\n  let tinted=light*mix(vec3<f32>(1.0),phaseColor,u.viewport.w*depthMask);\n  let hdr=mix(scene.rgb,tinted+trans*scene.rgb,clamp(u.reserved.w*mask,0.0,1.0));');
  code=replaceExact(code,'return vec4<f32>(min(hdr,vec3<f32>(60000.0)),depth);','return vec4<f32>(min(hdr,vec3<f32>(60000.0)),scene.a);');
  return code;
}
export const hostControl={enabled:false,scene:defaultState(),origin:[0,0,0],worldScale:16,amount:1,normalMask:0,surfaceFilm:0,transition:null,revision:0,status:'OFF',metrics:null};
export function validatePlacement(v){
  const scalar=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
  if(!Array.isArray(v.origin)||v.origin.length!==3||!v.origin.every(x=>scalar(x,-10000,10000))||!scalar(v.worldScale,1,128)||!scalar(v.amount,0,1)||!scalar(v.normalMask,0,1)||!scalar(v.surfaceFilm??0,0,1))throw Error('Invalid host placement or mask.');
  return {origin:[...v.origin],worldScale:v.worldScale,amount:v.amount,normalMask:v.normalMask,surfaceFilm:v.surfaceFilm??0};
}
export function hostPlan(plan,width,height,auxActive){
  if(!plan||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)return {allowed:false,extraBytes:0};
  // One HDR target and, only if needed, an additional SceneAux depth/normal/z + full depth-pyramid mip chain.
  const extraBytes=Math.ceil(width*height*(8+(auxActive?0:4+8+4+4*4/3)));
  const ceiling=Math.min(plan.budgetBytes,768*1024**2);
  // Keep the original plan's transition reserve, even if the legacy exceptional budget is larger.
  return {allowed:plan.estimatedBytes+extraBytes<=ceiling-Math.min(plan.transitionReserveBytes,ceiling*.25),extraBytes,ceiling};
}
export function packHostUniform(scene,placement,r,fieldTime,effectTime){
  const v=validatePlacement(placement),a=packUniform(scene,r.width,r.height,fieldTime,effectTime),u=r.uniforms;
  const position=Array.from(u.subarray(16,19),(x,i)=>(x-v.origin[i])/v.worldScale);
  a.set([...position,128],0);
  a.set([...u.subarray(28,31),u[27]],4);
  a.set(u.subarray(20,24),8);
  a.set([...u.subarray(24,27),fieldTime],12);
  a[26]=v.normalMask;a[27]=v.surfaceFilm;
  a.set([...(r.frameJitter||[0,0]),v.worldScale,v.amount],28);
  return a;
}
class HostVolume {
  constructor(g){this.g=g;this.r=g.r;this.d=g.d;this.target=null;this.fieldTime=0;this.effectTime=0;this.revision=-1;this.active=false;}
  async init(){
    this.layout=this.d.createBindGroupLayout({entries:[
      {binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:'uniform',minBindingSize:FLOATS*4}},
      ...[1,2,3,4].map(binding=>({binding,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'unfilterable-float'}}))
    ]});
    this.pipeline=await safePipeline(this.d,'V5 integrated spectral volume',hostShader(),'ray_main',['rgba16float'],this.d.createPipelineLayout({bindGroupLayouts:[this.layout]}));
    this.buffer=this.d.createBuffer({label:'V5 host scene parameters',size:FLOATS*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  }
  prepare(s,dt){
    const g=this.g,r=this.r,c=hostControl;
    const was=this.active;this.active=false;
    const plan=hostPlan(r.qualityPlan,r.width,r.height,g.auxActive);
    if(!c.enabled||!this.pipeline||!g.aux?.ready||!plan.allowed){
      if(this.target)this.release();
      if(this.ownsAux&&!g.auxActive)g.aux?.disposeTargets();
      this.ownsAux=false;c.status=!c.enabled?'OFF':!this.pipeline?'PIPELINE UNAVAILABLE':!g.aux?.ready?'SCENE AUX UNAVAILABLE':'BUDGET HOLD';
      c.metrics={active:false,extraBytes:0,requestedExtraBytes:plan.extraBytes};
      if(was)this.invalidate('V5 volume disabled / budget hold');
      return;
    }
    const placement=validatePlacement(c);
    this.active=true;this.ownsAux=!g.auxActive;
    if(this.ownsAux)g.aux.ensure(r.width,r.height,s);
    const key=r.width+'x'+r.height;
    if(!this.target||key!==this.size){
      this.release();this.target=texture(this.d,'V5 integrated HDR',r.width,r.height);this.size=key;this.bind=null;this.invalidate('V5 resource generation');
    }
    if(!was||this.revision!==c.revision){this.invalidate('V5 enable / scene edit');this.revision=c.revision;}
    const step=s.paused?0:Math.min(.1,Math.max(0,dt));
    if(c.transition){
      c.transition.elapsed+=step;
      const t=Math.min(1,c.transition.elapsed/c.transition.duration);
      c.scene=blendScene(c.transition.from,c.transition.to,t);
      if(t>=1)c.transition=null;
    }
    this.fieldTime=Math.max(-1e6,Math.min(1e6,this.fieldTime+step*c.scene.fieldRate));
    this.effectTime=Math.max(-1e6,Math.min(1e6,this.effectTime+step*c.scene.effectRate));
    this.d.queue.writeBuffer(this.buffer,0,packHostUniform(c.scene,placement,r,this.fieldTime,this.effectTime));
    c.status='ACTIVE';c.metrics={active:true,extraBytes:plan.extraBytes,estimatedCombinedBytes:r.qualityPlan.estimatedBytes+plan.extraBytes,auxReused:g.auxActive,dimensions:[r.width,r.height]};
  }
  invalidate(reason){this.g.temporal?.reset(null,reason);this.g.historyValid=false;this.g.previousImageValid=false;}
  before(encoder,s){if(this.active&&this.ownsAux)this.g.aux.encode(encoder,s,this.g.timing);}
  encode(encoder,input){
    const g=this.g;
    if(!this.active||!this.target)return input;
    if(!this.bind||this.lastHDR!==input||this.lastDepth!==g.aux.depth||this.lastNormal!==g.aux.surface){
      this.bind=this.d.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.buffer}},{binding:1,resource:g.aux.depth.createView()},{binding:2,resource:input.createView()},{binding:3,resource:g.aux.surface.createView()},{binding:4,resource:this.r.lutTexture.createView()}]});
      this.lastHDR=input;this.lastDepth=g.aux.depth;this.lastNormal=g.aux.surface;
    }
    renderPass(encoder,this.pipeline,this.bind,[this.target],'V5 Spectral Transport',g.timing);
    return this.target;
  }
  release(){if(this.target)this.r.retire([this.target]);this.target=null;this.bind=null;this.lastHDR=this.lastDepth=this.lastNormal=null;}
  dispose(){this.release();this.r.retire([this.buffer]);this.active=false;}
}
// Installed exclusively by the derived host entry. The original entry never imports this module.
const owners=new WeakMap();
let installed=false;
export function installHostBridge(){
  if(installed)return;installed=true;
  // V4.4b expanded the shared uniform to 80 vec4s but retained a 1024-byte
  // per-history allocation. Repair the derived host before any track is used.
  // This patch is not loaded by the preserved V4.4b application.
  const track=TemporalFieldGPU.prototype.track;
  TemporalFieldGPU.prototype.track=function(name,w,h){
    const t=track.call(this,name,w,h);
    if(t.uniform.size<KINETIC_UNIFORM_BYTES){
      const old=t.uniform;
      t.uniform=this.d.createBuffer({label:name+' V5 history controls',size:KINETIC_UNIFORM_BYTES,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
      this.g.r.retire([old]);
    }
    return t;
  };
  const p=KineticCompositorGPU.prototype,init=p.init,prepare=p.prepare,before=p.beforeScene,after=p.afterScene,dispose=p.dispose,metrics=p.metrics;
  p.init=async function(){await init.call(this);const v=new HostVolume(this);owners.set(this,v);try{await v.init();}catch(e){hostControl.status='V5 PIPELINE ERROR: '+e.message;this.fail('V5 spectral transport',e);}};
  p.prepare=function(s,dt){prepare.call(this,s,dt);owners.get(this)?.prepare(s,dt);};
  p.beforeScene=function(enc,s){before.call(this,enc,s);owners.get(this)?.before(enc,s);};
  p.afterScene=function(enc,s){
    const v=owners.get(this);
    if(!v?.active)return after.call(this,enc,s);
    const base=this.r.hdr;
    // Legacy HDR, previous-frame masks, volume, reconstruction, feedback, bloom and LUT now consume the V5 result.
    // The original resource identity is restored before the next host operation.
    try{this.r.hdr=v.encode(enc,base);return after.call(this,enc,s);}finally{this.r.hdr=base;}
  };
  p.metrics=function(){return {...metrics.call(this),spectralWorlds:{...hostControl.metrics,status:hostControl.status}};};
  p.dispose=function(){owners.get(this)?.dispose();owners.delete(this);return dispose.call(this);};
}
export function setHostScene(scene,duration=0){
  const next=validateState(scene);
  if(!Number.isFinite(duration)||duration<0||duration>20)throw Error('Transition duration out of range');
  hostControl.transition=duration?{from:validateState(hostControl.scene),to:next,duration,elapsed:0}:null;
  if(!duration)hostControl.scene=next;
  hostControl.revision++;
}
export function placeInView(){
  const r=window.__XENOFIELD__?.renderer;if(!r?.ready)throw Error('Start the legacy renderer first');
  hostControl.origin=Array.from(r.uniforms.subarray(16,19),(x,i)=>x+r.uniforms[28+i]*hostControl.worldScale*9);
  hostControl.revision++;
}
export function mountHostPanel(){
  const box=document.createElement('details');box.id='v5HostPanel';box.style.cssText='position:fixed;right:8px;bottom:34px;z-index:10000;width:310px;max-height:65vh;overflow:auto;background:#10202a;color:#d8f3ef;border:1px solid #598b8d;padding:9px;font:12px system-ui;';
  const sum=document.createElement('summary');sum.textContent='V5 SPECTRAL WORLDS · OFF';box.append(sum);
  const row=(label,el)=>{const l=document.createElement('label');l.style.cssText='display:flex;justify-content:space-between;align-items:center;margin:6px 0;gap:5px;';l.append(document.createTextNode(label),el);box.append(l);return el;};
  const b=(label,fn)=>{const el=document.createElement('button');el.textContent=label;el.onclick=()=>{try{fn();}catch(e){msg.textContent=e.message;}};box.append(el);return el;};
  const enabled=document.createElement('input');enabled.type='checkbox';row('Enable V5',enabled);enabled.onchange=()=>{hostControl.enabled=enabled.checked;hostControl.revision++;};
  const gallery=document.createElement('select');GALLERY.forEach((g,i)=>{const o=document.createElement('option');o.value=i;o.textContent=g.name;gallery.append(o);});row('World',gallery);
  const number=(label,val,min,max,step,fn)=>{const n=document.createElement('input');n.type='number';n.value=val;n.min=min;n.max=max;n.step=step;n.style.width='75px';row(label,n);n.onchange=()=>{try{const x=n.valueAsNumber;if(!Number.isFinite(x)||x<min||x>max)throw Error(label+' outside bounds');fn(x);hostControl.revision++;}catch(e){msg.textContent=e.message;}};return n;};
  let duration=2;
  number('Transition seconds',duration,0,20,.1,x=>duration=x);
  b('Load / transition',()=>setHostScene(defaultState(+gallery.value),duration));
  b('Place in current view',()=>{placeInView();axis.forEach((e,i)=>e.value=hostControl.origin[i].toFixed(2));});
  const axis=['X','Y','Z'].map((k,i)=>number('World '+k,0,-10000,10000,1,x=>hostControl.origin[i]=x));
  number('World scale',16,1,128,1,x=>hostControl.worldScale=x);
  number('Blend',1,0,1,.05,x=>hostControl.amount=x);
  number('Normal mask',0,0,1,.05,x=>hostControl.normalMask=x);
  number('Surface film / LUT',0,0,1,.05,x=>hostControl.surfaceFilm=x);
  const save=b('Export V5 layer',()=>{const blob=new Blob([JSON.stringify({scene:hostControl.scene,...validatePlacement(hostControl)},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='spectral-world-layer.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json';row('Import V5 layer',input);
  input.onchange=async()=>{try{const f=input.files[0];if(!f)return;if(f.size>65536)throw Error('Layer too large');const data=JSON.parse(await f.text()),scene=validateState(data.scene),placement=validatePlacement(data);Object.assign(hostControl,placement);setHostScene(scene);axis.forEach((e,i)=>e.value=placement.origin[i]);msg.textContent='Imported; numeric placement controls may need refresh.';}catch(e){msg.textContent=e.message;}};
  const msg=document.createElement('p');msg.textContent='Legacy projects and V5 layers are separately persisted.';box.append(msg);
  document.body.append(box);
  const tick=setInterval(()=>{sum.textContent='V5 SPECTRAL WORLDS · '+hostControl.status;if(hostControl.metrics?.active)msg.textContent='Combined estimated allocation '+(hostControl.metrics.estimatedCombinedBytes/1048576).toFixed(1)+' MiB';},500);
  window.addEventListener('pagehide',()=>clearInterval(tick),{once:true});
}
