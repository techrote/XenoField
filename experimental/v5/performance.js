import {validateState,validateVolume,wrapAngle} from './model.js';
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=x=>x*x*(3-2*x);
const vectors=['center','half','color','optical'],scalars=['density','frequency','detail','erosion','speed','phase'];
function blendVolume(a,b,t){
  if(!a&&!b)return null;
  if(!a)return {...b,density:b.density*smooth(t)};
  if(!b)return {...a,density:a.density*(1-smooth(t))};
  if(a.field!==b.field){
    // Fade mismatched topology to zero before switching the discrete equation.
    return t<.5?{...a,density:a.density*(1-smooth(t*2))}:{...b,density:b.density*smooth(t*2-1)};
  }
  const v={field:a.field};for(const k of vectors)v[k]=a[k].map((x,i)=>lerp(x,b[k][i],t));for(const k of scalars)v[k]=lerp(a[k],b[k],t);return validateVolume(v);
}
export function blendScene(from,to,t){
  const a=validateState(from),b=validateState(to);
  if(typeof t!=='number'||!Number.isFinite(t)||t<0||t>1)throw RangeError('Invalid transition fraction');
  if(t===0)return a;if(t===1)return b;
  const u=smooth(t),s={...a,volumes:[]};
  const count=Math.max(a.volumes.length,b.volumes.length);
  for(let i=0;i<count;i++){const v=blendVolume(a.volumes[i],b.volumes[i],u);if(v)s.volumes.push(v);}
  for(const k of ['pitch','distance','scale','exposure','prism','vignette','fieldRate','effectRate','orbitRate'])s[k]=lerp(a[k],b[k],u);
  s.yaw=wrapAngle(a.yaw+wrapAngle(b.yaw-a.yaw)*u);s.target=a.target.map((x,i)=>lerp(x,b.target[i],u));s.steps=Math.round(lerp(a.steps,b.steps,u));s.order=u<.5?a.order:b.order;s.skip=u<.5?a.skip:b.skip;
  return validateState(s);
}
