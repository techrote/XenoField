import assert from 'node:assert/strict';
import {GALLERY,defaultState,validateState} from './model.js';
import {blendScene,tourPose,tourDuration} from './performance.js';
import {hostShader,hostPlan,packHostUniform,validatePlacement} from './host.js';
let count=0;
for(let i=0;i<GALLERY.length;i++)for(let j=0;j<GALLERY.length;j++){
  const a=defaultState(i),b=defaultState(j);
  assert.deepEqual(blendScene(a,b,0),a);assert.deepEqual(blendScene(a,b,1),b);
  for(let k=0;k<=32;k++){const s=blendScene(a,b,k/32);assert.deepEqual(validateState(s),s);assert(s.volumes.length<=4);count++;}
}
for(let i=0;i<GALLERY.length;i++){const period=tourDuration(i);assert(period>=40);const a=tourPose(i,0),b=tourPose(i,period);assert.deepEqual(a,b);for(let k=0;k<=240;k++)validateState({...defaultState(i),...tourPose(i,k*period/240)});}
const a=defaultState(0),b=defaultState(1),m=blendScene(a,b,.5);assert.equal(m.volumes[0].density,0);
const plan={budgetBytes:768*2**20,estimatedBytes:300*2**20,transitionReserveBytes:200*2**20};
assert(hostPlan(plan,1920,1080,false).allowed);assert.equal(hostPlan(plan,100000,100000,true).allowed,false);assert.equal(hostPlan(plan,1920,1080,true).extraBytes,1920*1080*8);
const p={origin:[20,40,60],worldScale:10,amount:.5,normalMask:.2,surfaceFilm:.3};
assert.throws(()=>validatePlacement({...p,worldScale:0}));
const u=new Float32Array(176);u.set([30,60,90,0],16);u.set([1,0,0,2],20);u.set([0,1,0,.5],24);u.set([0,0,1,0],28);
const packed=packHostUniform(a,p,{width:320,height:160,uniforms:u,frameJitter:[.25,-.25]},3,4);
assert.deepEqual(Array.from(packed.slice(0,4)),[1,2,3,128]);assert.deepEqual(Array.from(packed.slice(28,32)),[.25,-.25,10,.5]);assert.equal(packed[7],.5);
const code=hostShader();for(const t of ['fn quad','sceneHDR','sceneDepth','sceneNormal','spectralLUT','opaqueDepth','return scene;'])assert(code.includes(t),t);
assert(!code.includes('light+trans*background(rd)'));
console.log('Host contracts passed: '+count+' bounded transition states; 2892 camera tour poses; placement, resource accounting, uniform and shader-adapter source contracts.');
