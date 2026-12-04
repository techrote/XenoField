import {SpectralRenderer} from './renderer.js';
import {defaultState} from './model.js';
import {tourPose} from './performance.js';
const $=id=>document.getElementById(id);
let cancelled=false,report=null,renderer=null;
const display=()=>{$('report').textContent=JSON.stringify(report,null,2);};
const quant=(a,p)=>{const b=a.filter(Number.isFinite).sort((x,y)=>x-y);return b.length?b[Math.ceil(b.length*p)-1]:null;};
const next=()=>new Promise(requestAnimationFrame);
function summarize(a){return {frames:a.length,completionP50:quant(a.map(x=>x.completion),.5),completionP95:quant(a.map(x=>x.completion),.95),completionP99:quant(a.map(x=>x.completion),.99),rayGpuP50:quant(a.map(x=>x.rayGpuMs),.5),rayGpuP95:quant(a.map(x=>x.rayGpuMs),.95),postGpuP50:quant(a.map(x=>x.postGpuMs),.5)};}
async function campaign(){
  cancelled=false;$('run').disabled=true;$('stop').disabled=false;$('save').disabled=true;
  report={schema:1,kind:'Owner browser GPU qualification',started:new Date().toISOString(),userAgent:navigator.userAgent,source:null,stages:[],disposition:'RUNNING'};
  const guard=()=>{if(cancelled)throw Error('Owner stopped campaign');};
  try{
    try{const response=await fetch('../../qualification-source.json',{cache:'no-store'});if(response.ok)report.source=await response.json();}catch{}
    const width=+$('resolution').value,duration=+$('duration').value;if(![960,1920].includes(width)||![60,180].includes(duration))throw Error('Invalid campaign bounds');
    renderer=await SpectralRenderer.create($('ownerCanvas'),message=>{report.diagnostic=message;display();});
    renderer.fixedExtent={width,height:width*9/16};report.adapter=renderer.adapterInfo;report.timestampSupported=renderer.timestampSupported;
    const s={...defaultState(),scale:1,steps:64,yaw:0,pitch:0,distance:12,orbitRate:0};
    s.volumes[0].center=[0,0,4];s.volumes[0].half=[2,2,1];s.volumes[1].center=[0,0,-4];s.volumes[1].half=[2,2,1];
    const read={};
    for(const skip of [false,true]){
      const a=[],stage={name:skip?'Optimized fixed scene':'Reference fixed scene',status:'RUNNING'};report.stages.push(stage);display();
      for(let i=0;i<4;i++){guard();if(!await renderer.draw({...s,skip},1,2))throw Error('Warm-up frame unavailable');await next();}
      const begin=performance.now();
      for(let i=0;i<16&&performance.now()-begin<120000;i++){guard();if(!await renderer.draw({...s,skip},1,2))throw Error('Frame unavailable');a.push({...renderer.samples.at(-1)});await next();}
      const pixels=await renderer.readHDR();read[skip?'opt':'ref']=pixels;
      Object.assign(stage,{status:a.length===16?'COMPLETE':'INCONCLUSIVE',...summarize(a),effective:[pixels.width,pixels.height],estimatedTextureBytes:renderer.plan.bytes});display();
    }
    guard();const a=read.ref.bytes,b=read.opt.bytes;if(a.length!==b.length)throw Error('Matched size disagreement');
    // Exact half-float representation comparison; allow the stated numeric tolerance rather than compare encodings.
    function half(bits){const sign=bits&32768?-1:1,e=(bits>>10)&31,m=bits&1023;return e===31?(m?NaN:sign*Infinity):e===0?sign*m*2**-24:sign*(1+m/1024)*2**(e-15);}
    const av=new DataView(a.buffer,a.byteOffset,a.byteLength),bv=new DataView(b.buffer,b.byteOffset,b.byteLength);let diff=0;
    for(let i=0;i<a.length;i+=2){const x=half(av.getUint16(i,true)),y=half(bv.getUint16(i,true));if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Nonfinite HDR sample');diff=Math.max(diff,Math.abs(x-y));}
    report.stages.push({name:'Matched quality',status:diff<=.002?'PASS':'FAIL',maxDifference:diff});if(diff>.002)throw Error('Optimized/reference mismatch');
    const stage={name:'Continuous camera and field evolution',status:'RUNNING'};report.stages.push(stage);const begin=performance.now(),samples=[],allocations=renderer.allocations;
    while(performance.now()-begin<duration*1000&&samples.length<duration*120){
      guard();const t=(performance.now()-begin)/1000;
      if(!await renderer.draw({...defaultState(0),...tourPose(0,t),scale:1,steps:64},t,t))throw Error('Sustained frame unavailable');
      samples.push({...renderer.samples.at(-1)});if(samples.length%12===0){Object.assign(stage,summarize(samples),{elapsedSeconds:t});display();}await next();
    }
    const elapsed=(performance.now()-begin)/1000;Object.assign(stage,summarize(samples),{elapsedSeconds:elapsed,allocationDelta:renderer.allocations-allocations,metrics:renderer.metrics(),status:elapsed>=duration&&samples.length>=30&&renderer.allocations===allocations?'COMPLETE':'INCONCLUSIVE'});
    const qualified=report.stages.every(x=>x.status==='COMPLETE'||x.status==='PASS')&&!renderer.errors.length&&!renderer.closed&&!!report.source?.commit&&report.adapter?.isFallbackAdapter!==true;
    report.disposition=qualified?'TECHNICAL CAMPAIGN PASS; OWNER RESPONSIVENESS REVIEW REQUIRED':'INCONCLUSIVE / HOLD';
  }catch(e){report.disposition=cancelled?'STOPPED / HOLD':'FAIL / BLOCKED';report.error=String(e);}
  finally{renderer?.dispose();renderer=null;report.finished=new Date().toISOString();display();$('run').disabled=false;$('stop').disabled=true;$('save').disabled=false;}
}
$('run').onclick=campaign;$('stop').onclick=()=>{cancelled=true;};$('save').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='xenofield-v5-owner-qualification.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
window.addEventListener('pagehide',()=>{cancelled=true;renderer?.dispose();});
