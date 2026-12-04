import {GALLERY,defaultState,validateState} from './model.js';
import {SpectralRenderer} from './renderer.js';
const $=id=>document.getElementById(id);
function half(bits){const s=bits&32768?-1:1,e=(bits>>10)&31,m=bits&1023;return e===31?(m?NaN:s*Infinity):e===0?s*m*2**-24:s*(1+m/1024)*2**(e-15);}
function samples(read){
  const d=new DataView(read.bytes.buffer,read.bytes.byteOffset,read.bytes.byteLength);
  return Array.from({length:d.byteLength/2},(_,i)=>half(d.getUint16(i*2,true)));
}
function capture(name,read){
  const values=samples(read),c=document.createElement('canvas');c.width=read.width;c.height=read.height;const ctx=c.getContext('2d'),img=ctx.createImageData(c.width,c.height);
  for(let i=0;i<values.length;i+=4){for(let j=0;j<3;j++)img.data[i+j]=Math.round(255*Math.pow(1-Math.exp(-Math.max(0,values[i+j])*1.2),1/2.2));img.data[i+3]=255;}
  ctx.putImageData(img,0,0);const fig=document.createElement('figure');fig.style.margin='0';const cap=document.createElement('figcaption');cap.textContent=name;fig.append(c,cap);$('captures').append(fig);return c.toDataURL('image/png');
}
let report=null;
async function campaign(){
  $('run').disabled=true;$('save').disabled=true;$('captures').replaceChildren();
  report={kind:'Native WebGPU qualification',userAgent:navigator.userAgent,results:[],captures:[],metrics:null};
  let r;
  const log=()=>{$('result').textContent=JSON.stringify({...report,captures:report.captures.map(x=>({name:x.name,data:'PNG stored in report'}))},null,2);};
  const check=(name,pass,detail={})=>{report.results.push({name,pass,...detail});log();if(!pass)throw Error(name+' failed');};
  try{
    r=await SpectralRenderer.create($('test'),message=>{report.diagnostic=message;log();});
    for(let i=0;i<GALLERY.length;i++){
      const s={...defaultState(i),scale:1,steps:64,orbitRate:0};
      await r.draw(s,1,2);const read=await r.readHDR(),a=samples(read);
      let min=Infinity,max=-Infinity,depthCount=0;
      for(let k=0;k<a.length;k+=4){min=Math.min(min,a[k],a[k+1],a[k+2]);max=Math.max(max,a[k],a[k+1],a[k+2]);if(a[k+3]>0)depthCount++;}
      check(GALLERY[i].name,a.every(Number.isFinite)&&max-min>.03&&depthCount>0,{min,max,depthCount,width:read.width,height:read.height});
      report.captures.push({name:GALLERY[i].name,data:capture(GALLERY[i].name,read)});
    }
    const s={...defaultState(),scale:1,steps:96,orbitRate:0};
    s.volumes[0].center=[0,0,4];s.volumes[0].half=[2,2,1];s.volumes[1].center=[0,0,-4];s.volumes[1].half=[2,2,1];s.yaw=0;s.pitch=0;
    await r.draw({...s,skip:false},1,2);const baseline=samples(await r.readHDR());
    await r.draw({...s,skip:true},1,2);const optimized=samples(await r.readHDR());
    const maxDifference=baseline.reduce((m,v,i)=>Math.max(m,Math.abs(v-optimized[i])),0);
    check('Conservative skipping / same midpoint lattice',Number.isFinite(maxDifference)&&maxDifference<=.002,{maxDifference});
    check('Scene schema round trip',JSON.stringify(validateState(JSON.parse(JSON.stringify(s))))===JSON.stringify(validateState(s)));
    await r.draw({...s,volumes:[]},0,0);check('Empty scene',samples(await r.readHDR()).every((v,i)=>Number.isFinite(v)&&(i%4!==3||v===0)));
    const before=r.allocations;
    for(let i=0;i<120;i++)await r.draw({...s,yaw:(i-60)/80},i/60,i/60);
    check('120-frame camera/clock campaign and persistent target',r.allocations===before&&!r.closed&&r.errors.length===0);
    report.metrics=r.metrics();
    await r.draw({...s,scale:.5},0,0);check('Resize releases old target',r.allocations===before+1);
    r.dispose();r=null;
    r=await SpectralRenderer.create($('test'),message=>{report.diagnostic=message;log();});
    await r.draw({...s,scale:.5},0,0);check('Device recreation',r.frameCount===1&&!r.closed);
    report.disposition='PASS (bounded browser campaign only)';
  }catch(e){report.disposition='FAIL / BLOCKED';report.error=String(e);}
  finally{r?.dispose();log();$('run').disabled=false;$('save').disabled=false;window.v5Qualification=report;}
}
$('run').onclick=campaign;
$('save').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='xenofield-v5-qualification.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
