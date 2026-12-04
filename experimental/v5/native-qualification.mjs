import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {create,globals} from 'webgpu';
import {SpectralRenderer} from './renderer.js';
import {GALLERY,defaultState} from './model.js';
import {hostControl,setHostScene,installHostBridge} from './host.js';
import {readTexture,statistics,writePresentationPNG} from '../../tools/gpu-readback.mjs';
import {XenofieldRenderer} from '../../src/render/renderer.js';
import {StateStore} from '../../src/core/store.js';
import {DEFAULTS,cleanSettings} from '../../src/core/parameters.js';
Object.assign(globalThis,globals);Object.defineProperty(globalThis.navigator,'gpu',{configurable:true,value:create(['backend=vulkan'])});globalThis.window={devicePixelRatio:1};globalThis.devicePixelRatio=1;
const originalFetch=globalThis.fetch;globalThis.fetch=async(url,opts)=>{const u=url instanceof URL?url:new URL(String(url),new URL('../../',import.meta.url));if(u.protocol==='file:')return new Response(await fs.readFile(fileURLToPath(u)));return originalFetch(url,opts);};
const out=fileURLToPath(new URL('./evidence/native-run/',import.meta.url));await fs.mkdir(out,{recursive:true});
class OffscreenCanvas{
  constructor(w=160,h=96){this.clientWidth=w;this.clientHeight=h;this.width=w;this.height=h;this.context={configure:cfg=>{this.device=cfg.device;this.format=cfg.format;},unconfigure:()=>{this.target?.destroy();this.target=null;},getCurrentTexture:()=>{if(!this.target||this.target.width!==this.width||this.target.height!==this.height){const old=this.target;this.target=this.device.createTexture({label:'Native offscreen presentation',size:[this.width,this.height],format:this.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});if(old)this.device.queue.onSubmittedWorkDone().then(()=>old.destroy());}return this.target;}};}
  getContext(name){assert.equal(name,'webgpu');return this.context;}
  getBoundingClientRect(){return {width:this.clientWidth,height:this.clientHeight};}
}
const report={kind:'Dawn software Vulkan; actual offscreen shader execution, not browser presentation or target hardware performance',cases:[],errors:[],adapter:null,disposition:'RUNNING'};
const persist=()=>fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));
const check=async(name,fn)=>{try{const result=await fn();report.cases.push({name,pass:true,...result});console.log('PASS',name);await persist();return result;}catch(e){report.cases.push({name,pass:false,error:String(e)});console.error('FAIL',name,e);await persist();throw e;}};
const log=m=>{report.errors.push(m);console.error(m);};
let standalone,host,store;
try{
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});assert(adapter,'No native Vulkan adapter');
  report.adapter={vendor:adapter.info.vendor,architecture:adapter.info.architecture,device:adapter.info.device,description:adapter.info.description};
  const d=await adapter.requestDevice({requiredFeatures:adapter.features.has('timestamp-query')?['timestamp-query']:[]}),canvas=new OffscreenCanvas();
  standalone=new SpectralRenderer(canvas,d,canvas.context,'rgba8unorm',log);await standalone.init();
  const hashes=new Set();let skipMaxDifference=0;
  for(let i=0;i<GALLERY.length;i++)await check(GALLERY[i].name,async()=>{
    const s={...defaultState(i),scale:1,steps:64,orbitRate:0};assert(await standalone.draw(s,1,2));
    const optimized=await readTexture(d,standalone.target),hdr=statistics(optimized),present=await readTexture(d,canvas.target),stats=statistics(present);
    assert(await standalone.draw({...s,skip:false},1,2));const reference=await readTexture(d,standalone.target);let difference=0;for(let k=0;k<reference.values.length;k++)difference=Math.max(difference,Math.abs(reference.values[k]-optimized.values[k]));assert(difference<=.002,'Field support mismatch '+difference);skipMaxDifference=Math.max(skipMaxDifference,difference);
    assert.equal(hdr.nonfinite,0);assert.equal(stats.nonfinite,0);assert(hdr.max[3]>0);assert(Math.max(...hdr.max.slice(0,3))-Math.min(...hdr.min.slice(0,3))>.03);
    assert(!hashes.has(stats.sha256),'Distinct presentation required');hashes.add(stats.sha256);
    await writePresentationPNG(path.join(out,'world-'+String(i+1).padStart(2,'0')+'.png'),present);return {hdr,presentation:stats,skipMaxDifference:difference};
  });
  await check('Gap skip exact lattice',async()=>{
    const s={...defaultState(),scale:1,steps:96,yaw:0,pitch:0};s.volumes[0].center=[0,0,4];s.volumes[0].half=[2,2,1];s.volumes[1].center=[0,0,-4];s.volumes[1].half=[2,2,1];
    await standalone.draw({...s,skip:false},1,2);const a=(await readTexture(d,standalone.target)).values;
    await standalone.draw({...s,skip:true},1,2);const b=(await readTexture(d,standalone.target)).values;
    let max=0;for(let i=0;i<a.length;i++)max=Math.max(max,Math.abs(a[i]-b[i]));assert(max<=.002,'Skip mismatch '+max);return {maxDifference:max};
  });
  await check('Matched performance cohorts',async()=>{
    const s={...defaultState(0),scale:1,steps:96};const modes={reference:[],optimized:[]};
    for(let round=0;round<6;round++)for(const skip of (round%2?[true,false]:[false,true]))for(let k=0;k<4;k++){
      assert(await standalone.draw({...s,skip},1,2));modes[skip?'optimized':'reference'].push({...standalone.samples.at(-1)});
    }
    const q=(a,key,p)=>{const x=a.map(z=>z[key]).filter(Number.isFinite).sort((a,b)=>a-b);return x.length?x[Math.ceil(x.length*p)-1]:null;};
    const metrics=Object.fromEntries(Object.entries(modes).map(([key,a])=>[key,{count:a.length,completionP50:q(a,'completion',.5),completionP95:q(a,'completion',.95),rayGpuP50:q(a,'rayGpuMs',.5)}]));
    return {metrics,scope:'Matched software Vulkan; not target GPU.'};
  });
  await check('Sample-count convergence characterization',async()=>{
    const rows=[];
    for(const index of [0,1,11]){const s={...defaultState(index),scale:.5};await standalone.draw({...s,steps:160},1,2);const ref=(await readTexture(d,standalone.target)).values;
      for(const steps of [32,64,96]){await standalone.draw({...s,steps},1,2);const image=(await readTexture(d,standalone.target)).values;let sum=0,n=0;for(let k=0;k<ref.length;k++){if(k%4===3)continue;sum+=(image[k]-ref[k])**2;n++;}const rmse=Math.sqrt(sum/n);assert(Number.isFinite(rmse));rows.push({world:GALLERY[index].name,steps,referenceSteps:160,rmse});}
    }return {rows,scope:'160 steps is an internal comparison, not ground truth.'};
  });
  await check('Empty scene and sustained resource reuse',async()=>{
    const s={...defaultState(),steps:32,scale:.5};await standalone.draw({...s,volumes:[]},0,0);assert.equal(statistics(await readTexture(d,standalone.target)).max[3],0);
    const allocations=standalone.allocations,start=performance.now();
    for(let i=0;i<240;i++)assert(await standalone.draw({...s,yaw:(i-120)/100},i/60,i/60));
    assert.equal(standalone.allocations,allocations);assert(!standalone.errors.length);return {elapsedMs:performance.now()-start,metrics:standalone.metrics()};
  });
  report.skipMaxDifference=skipMaxDifference;standalone.dispose();standalone=null;installHostBridge();
  const c=new OffscreenCanvas(128,80);host=new XenofieldRenderer(c,log);store=new StateStore(null);
  let s=cleanSettings({...DEFAULTS,sceneMode:'field',sourceWidth:32,envMapWidth:64,meshResolution:64,renderScale:1,displayFPS:30,paused:true});
  await host.init(s);assert(host.ready);assert.deepEqual(host.kinetic.errors,{});
  const frame=async(settings=s)=>{assert(host.render(1/30,settings,store.palettes[settings.lutSlot]));await host.device.queue.onSubmittedWorkDone();await new Promise(resolve=>setTimeout(resolve,0));assert(host.ready&&!host.lost);return statistics(await readTexture(host.device,c.target));};
  let baseline;
  await check('Host neutral bypass',async()=>{hostControl.enabled=false;await frame();baseline=await frame();assert(!host.kinetic.passCounts['V5 Spectral Transport']);return {baseline};});
  await check('Host volume + original HDR scene',async()=>{
    hostControl.enabled=true;hostControl.origin=Array.from(host.uniforms.subarray(16,19),(x,i)=>x+host.uniforms[28+i]*16*9);hostControl.worldScale=16;setHostScene({...defaultState(1),steps:48});
    const stats=await frame();assert(host.kinetic.passCounts['V5 Spectral Transport']);assert(stats.sha256!==baseline.sha256);assert.equal(stats.nonfinite,0);
    await writePresentationPNG(path.join(out,'host-field.png'),await readTexture(host.device,c.target));return {stats,passes:host.kinetic.passCounts,metrics:host.kinetic.metrics().spectralWorlds};
  });
  await check('Host exact disabled restoration',async()=>{hostControl.enabled=false;const stats=await frame();assert.equal(stats.sha256,baseline.sha256);assert(!host.kinetic.passCounts['V5 Spectral Transport']);return {stats};});
  await check('Host depth / LUT / signed bloom / feedback integration',async()=>{
    hostControl.enabled=true;hostControl.surfaceFilm=.5;setHostScene({...defaultState(0),steps:32});hostControl.origin=[0,12,0];hostControl.worldScale=12;
    s=cleanSettings({...s,sceneMode:'liquid',paused:false,colourEnabled:true,positiveEnabled:true,darkEnabled:true,feedbackEnabled:true,temporalSamples:'2'});
    await frame(s);const stats=await frame(s);assert.equal(stats.nonfinite,0);for(const key of ['V5 Spectral Transport','SceneAux','Colour LUT','Positive Bloom','Dark Bloom','Feedback','Temporal'])assert(host.kinetic.passCounts[key],key);
    await writePresentationPNG(path.join(out,'host-composite.png'),await readTexture(host.device,c.target));return {stats,passes:host.kinetic.passCounts,metrics:host.metrics()};
  });
  await check('Host procedural clouds + cached XenoVolume histories',async()=>{
    s=cleanSettings({...s,sceneMode:'field',procCloudEnabled:true,procCloudCacheRes:16,procCloudRaySteps:8,procCloudLightSteps:1,volumeEnabled:true,volumeResolution:'16',volumeRenderScale:'4',volumeSteps:'8',volumeTemporal:true});
    const stats=await frame(s);assert.equal(stats.nonfinite,0);
    for(const key of ['V5 Spectral Transport','Cloud Raymarch','Cloud Composite','Volume Raymarch','Volume Composite','Temporal'])assert(host.kinetic.passCounts[key],key);
    for(const [name,t] of host.kinetic.temporal.tracks)assert.equal(t.uniform.size,1280,name);
    await writePresentationPNG(path.join(out,'host-cloud-volume.png'),await readTexture(host.device,c.target));
    return {stats,passes:host.kinetic.passCounts,metrics:host.kinetic.metrics()};
  });
  assert.equal(report.errors.length,0);report.disposition='PASS (bounded native offscreen campaign only)';
}catch(e){report.disposition='FAIL / BLOCKED';report.error=String(e);process.exitCode=1;console.error(e);}
finally{standalone?.dispose();host?.dispose();store?.dispose();await persist();}
