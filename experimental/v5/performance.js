import {validateState,validateVolume,wrapAngle,defaultState} from './model.js';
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

// Bounded world-specific exploration loops. Smoothstep easing produces zero velocity at every join.
const TOUR_KEYS=[[42,[1.1,0.12,4.6,[0,-0.6,-1]],[-0.55,-0.15,2.7,[0,-0.4,0]],[2.1,0.38,7.5,[0.4,-0.2,0]]],[48,[1.4,0.03,5,[1,0,0]],[-0.2,0.2,2.8,[-0.5,0.3,0]],[2.3,-0.25,7,[0.5,0,0]]],[52,[0.9,0.07,4.4,[0,-1.1,0]],[1.6,0.05,3,[1,-0.75,-1]],[2.1,0.26,6.8,[0,-0.6,0]]],[54,[0.95,0.05,5.3,[0,-1.7,0]],[1.5,-0.25,3.2,[0,1.5,0]],[2.4,0.1,8,[0,0.8,0]]],[46,[1.8,0.45,6,[0,0.3,0]],[2.9,-0.1,4.2,[0,0,0]],[-1,0.25,6,[0,0,0]]],[40,[1.4,0.5,4.8,[0.6,0,0]],[2.4,-0.1,3.2,[0.4,0,0]],[-0.7,0.2,5.5,[0,0,0]]],[50,[1.1,0.04,5.5,[0,-0.5,0]],[1.8,-0.07,3.3,[1,-0.3,-1]],[-1.3,0.32,7,[0,0,0]]],[44,[1.4,0.1,4.7,[0,0,0]],[2.2,-0.18,2.3,[0,0,0]],[-1,0.25,6,[0,0,0]]],[48,[0.9,0.04,4.6,[0,-0.6,0]],[1.5,0.1,3.2,[1,-0.8,-1]],[2.5,0.26,6.7,[0,-0.5,0]]],[46,[1.1,0.07,4.5,[-1,0.1,0]],[1.6,-0.23,3.5,[1,0.4,0]],[2.4,0.27,6,[0,0,0]]],[56,[1.4,0.06,5.5,[-2,0,0]],[2.2,-0.1,3.8,[1,0,1]],[-0.9,0.3,7,[0.5,0,0]]],[42,[1.4,0.1,4.8,[0,0,0]],[2.3,-0.2,2.9,[0,0,0]],[-1.1,0.3,6,[0,0,0]]]];
export const cameraFrom=s=>({yaw:s.yaw,pitch:s.pitch,distance:s.distance,target:[...s.target]});
export function blendCamera(a,b,t){
  const u=smooth(Math.max(0,Math.min(1,t)));
  return {yaw:wrapAngle(a.yaw+wrapAngle(b.yaw-a.yaw)*u),pitch:lerp(a.pitch,b.pitch,u),distance:lerp(a.distance,b.distance,u),target:a.target.map((x,i)=>lerp(x,b.target[i],u))};
}
export function tourPose(index,time){
  const path=TOUR_KEYS[index];if(!path||!Number.isFinite(time))throw Error('Invalid camera tour');
  const [period,...poses]=path,keys=[cameraFrom(defaultState(index)),...poses.map(([yaw,pitch,distance,target])=>({yaw,pitch,distance,target}))];
  const q=((time%period)+period)%period/period*keys.length,k=Math.floor(q);
  return blendCamera(keys[k],keys[(k+1)%keys.length],q-k);
}
export const tourDuration=index=>TOUR_KEYS[index]?.[0]||0;
