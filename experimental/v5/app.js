import {GALLERY,FIELD_NAMES,MAX_VOLUMES,defaultState,validateState,wrapAngle} from './model.js';
import {SpectralRenderer} from './renderer.js';
import {blendScene,blendCamera,cameraFrom,tourPose,tourDuration} from './performance.js';
const $=id=>document.getElementById(id),canvas=$('view'),report=msg=>{$('status').textContent=msg;};
let state=defaultState(),selected=0,chosen=0,renderer=null,running=false,paused=false,fieldTime=0,effectTime=0,last=0,dirty=true,starting=false,transition=null,transitionSeconds=2,tour=null;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const safeChange=mutate=>{
  try{const next=structuredClone(state);mutate(next);state=validateState(next);transition=null;tour=null;updateTourButton();dirty=true;return true;}catch(e){report('Rejected: '+e.message);return false;}
};
const getVolume=s=>s.volumes[selected];
function number(parent,label,min,max,step,read,write){
  const row=document.createElement('label');row.className='control';
  const text=document.createElement('span');text.textContent=label;
  const range=document.createElement('input'),direct=document.createElement('input');
  range.type='range';direct.type='number';
  for(const input of [range,direct]){input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label',label);}
  const refresh=()=>{range.value=read();direct.value=Number(read().toFixed(5));};
  const change=input=>{const x=input.valueAsNumber;if(Number.isFinite(x))safeChange(s=>write(s,x));refresh();};
  range.addEventListener('input',()=>change(range));direct.addEventListener('change',()=>change(direct));row.append(text,range,direct);parent.append(row);refresh();
}
function choice(parent,label,options,read,write){
  const row=document.createElement('label');row.className='selectControl';const span=document.createElement('span');span.textContent=label;const select=document.createElement('select');
  options.forEach((x,i)=>{const option=document.createElement('option');option.value=i;option.textContent=x;select.append(option);});select.value=read();
  select.onchange=()=>{safeChange(s=>write(s,+select.value));select.value=read();};row.append(span,select);parent.append(row);
}
function updateTourButton(){$('tour').disabled=chosen<0;$('tour').textContent=tour?'Stop exploration':'Explore world';}
function refresh(){
  updateTourButton();
  [...$('gallery').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
  $('description').textContent=chosen>=0?GALLERY[chosen].description:'Imported/custom composition';
  const scene=$('sceneControls');scene.replaceChildren();
  for(const [label,key,lo,hi,step] of [['Distance','distance',.25,64,.05],['Ray steps','steps',16,160,1],['Render scale','scale',.25,1,.05],['Field clock','fieldRate',-2,2,.05],['Effect clock','effectRate',-2,2,.05],['Auto orbit','orbitRate',-.5,.5,.01]])number(scene,label,lo,hi,step,()=>state[key],(s,x)=>s[key]=x);
  number(scene,'Transition sec',0,20,.1,()=>transitionSeconds,(_s,x)=>transitionSeconds=x);
  const profiles=document.createElement('div');profiles.className='actions';for(const [label,scale,steps] of [['Fast',.5,48],['Balanced',.75,96],['Detail',1,160]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{safeChange(s=>{s.scale=scale;s.steps=steps;});refresh();};profiles.append(b);}scene.append(profiles);
  choice(scene,'Empty-space skip',['Reference lattice','Conservative skip'],()=>state.skip?1:0,(s,x)=>s.skip=!!x);
  const effects=$('effects');effects.replaceChildren();
  for(const [label,key,lo,hi] of [['Exposure','exposure',.1,8],['Depth prism','prism',0,1],['Vignette','vignette',0,1]])number(effects,label,lo,hi,.02,()=>state[key],(s,x)=>s[key]=x);
  choice(effects,'Order',['Prism → tone','Tone → prism'],()=>state.order,(s,x)=>s.order=x);
  const select=$('volumeSelect');select.replaceChildren();state.volumes.forEach((v,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+' · '+FIELD_NAMES[v.field];select.append(o);});
  selected=clamp(selected,0,Math.max(0,state.volumes.length-1));select.value=selected;
  $('add').disabled=state.volumes.length===MAX_VOLUMES;$('remove').disabled=state.volumes.length===0;
  const box=$('volumeControls');box.replaceChildren();if(!state.volumes.length)return;
  choice(box,'Field',FIELD_NAMES,()=>getVolume(state).field,(s,x)=>getVolume(s).field=x);
  ['X','Y','Z'].forEach((axis,i)=>{
    number(box,'Position '+axis,-32,32,.1,()=>getVolume(state).center[i],(s,x)=>getVolume(s).center[i]=x);
    number(box,'Half size '+axis,.1,16,.1,()=>getVolume(state).half[i],(s,x)=>getVolume(s).half[i]=x);
    number(box,'Colour '+['R','G','B'][i],0,1,.01,()=>getVolume(state).color[i],(s,x)=>getVolume(s).color[i]=x);
  });
  for(const [label,key,lo,hi,step] of [['Density','density',0,8,.05],['Frequency','frequency',.25,24,.05],['Nested detail','detail',0,1,.02],['Erosion','erosion',0,1,.02],['Field speed','speed',-2,2,.02],['Phase','phase',-100,100,.1]])number(box,label,lo,hi,step,()=>getVolume(state)[key],(s,x)=>getVolume(s)[key]=x);
  ['Emission','Absorption','Scattering','Film cue'].forEach((label,i)=>number(box,label,0,4,.02,()=>getVolume(state).optical[i],(s,x)=>getVolume(s).optical[i]=x));
}
GALLERY.forEach((g,i)=>{const b=document.createElement('button');b.textContent=g.name;b.title=g.description;b.onclick=()=>{tour=null;const next=defaultState(i);if(running&&!paused&&transitionSeconds>0){transition={from:validateState(state),to:next,elapsed:0,duration:transitionSeconds};}else{state=next;transition=null;}chosen=i;selected=0;dirty=true;refresh();};$('gallery').append(b);});
$('volumeSelect').onchange=()=>{selected=+$('volumeSelect').value;refresh();};
$('add').onclick=()=>{if(safeChange(s=>s.volumes.push({...structuredClone(defaultState().volumes[0]),center:[0,0,0]}))){selected=state.volumes.length-1;chosen=-1;refresh();}};
$('remove').onclick=()=>{if(safeChange(s=>s.volumes.splice(selected,1))){chosen=-1;refresh();}};
$('tour').onclick=()=>{if(tour){tour=null;updateTourButton();return;}if(chosen<0)return;transition=null;tour={index:chosen,elapsed:0,from:cameraFrom(state)};updateTourButton();};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause';dirty=true;};
$('resetClock').onclick=()=>{fieldTime=0;effectTime=0;dirty=true;};
$('save').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='xenofield-v5.scene.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('load').onchange=async()=>{try{const f=$('load').files[0];if(!f)return;if(f.size>65536)throw Error('Scene file exceeds 64 KiB');state=validateState(JSON.parse(await f.text()));transition=null;tour=null;chosen=-1;selected=0;dirty=true;refresh();report('Scene imported.');}catch(e){report('Import rejected: '+e.message);}finally{$('load').value='';}};
let drag=null;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};};
canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};safeChange(s=>{if(e.shiftKey){const f=s.distance*.002;s.target[0]=clamp(s.target[0]-Math.cos(s.yaw)*dx*f,-32,32);s.target[2]=clamp(s.target[2]+Math.sin(s.yaw)*dx*f,-32,32);s.target[1]=clamp(s.target[1]+dy*f,-32,32);}else{s.yaw=wrapAngle(s.yaw-dx*.005);s.pitch=clamp(s.pitch+dy*.005,-1.5,1.5);}});};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;};
canvas.addEventListener('wheel',e=>{e.preventDefault();safeChange(s=>s.distance=clamp(s.distance*Math.exp(e.deltaY*.001),.25,64));},{passive:false});
new ResizeObserver(()=>{dirty=true;}).observe(canvas);
async function loop(t){
  if(!running||!renderer||renderer.closed){running=false;$('start').disabled=false;$('start').textContent='Start WebGPU';return;}
  const dt=last?Math.min(.1,(t-last)/1000):0;last=t;
  if(!paused&&transition){transition.elapsed+=dt;const fraction=Math.min(1,transition.elapsed/transition.duration);state=blendScene(transition.from,transition.to,fraction);if(fraction>=1){transition=null;refresh();}dirty=true;}
  if(!paused&&tour){tour.elapsed+=dt;const pose=tour.elapsed<2?blendCamera(tour.from,tourPose(tour.index,0),tour.elapsed/2):tourPose(tour.index,tour.elapsed-2);Object.assign(state,pose);dirty=true;}
  if(!paused){fieldTime=clamp(fieldTime+dt*state.fieldRate,-1e6,1e6);effectTime=clamp(effectTime+dt*state.effectRate,-1e6,1e6);if(!drag&&!tour&&!transition)state.yaw=wrapAngle(state.yaw+dt*state.orbitRate);dirty=true;}
  try{if(dirty){dirty=false;await renderer.draw(state,fieldTime,effectTime);const m=renderer.metrics();$('metrics').textContent=m.effective.join(' × ')+' / requested '+m.requested.join(' × ')+' · '+(m.estimatedTextureBytes/1048576).toFixed(1)+' MiB estimated · completion p50/p95 '+(m.completionP50??0).toFixed(1)+' / '+(m.completionP95??0).toFixed(1)+' ms · '+m.frameCount+' frames'+(m.timestampSupported?' · ray/post GPU '+(m.rayGpuP50??0).toFixed(2)+' / '+(m.postGpuP50??0).toFixed(2)+' ms':'');}}
  catch(e){running=false;$('start').disabled=false;$('start').textContent='Start WebGPU';report('Render failed: '+e.message);return;}
  requestAnimationFrame(loop);
}
$('start').onclick=async()=>{if(starting||running)return;starting=true;$('start').disabled=true;try{renderer?.dispose();report('Compiling native WebGPU pipelines…');renderer=await SpectralRenderer.create(canvas,report);running=true;last=0;dirty=true;report('Native WebGPU active; completion metrics are not isolated GPU timestamps.');requestAnimationFrame(loop);}catch(e){report(e.message);$('start').disabled=false;}finally{starting=false;}};
window.addEventListener('pagehide',()=>{running=false;renderer?.dispose();});
refresh();
