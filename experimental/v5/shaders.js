// Shared, readable native WGSL. RGB optical transport; no true spectral claim.
const COMMON=`
struct Volume {
  centerField: vec4<f32>,
  halfFrequency: vec4<f32>,
  colorDensity: vec4<f32>,
  optical: vec4<f32>,
  shape: vec4<f32>,
}
struct Params {
  originFar: vec4<f32>,
  forwardFov: vec4<f32>,
  rightAspect: vec4<f32>,
  upTime: vec4<f32>,
  options: vec4<f32>,
  viewport: vec4<f32>,
  effects: vec4<f32>,
  reserved: vec4<f32>,
  volumes: array<Volume,4>,
}
@group(0) @binding(0) var<uniform> u: Params;
@vertex fn vs(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
  let positions = array<vec2<f32>,3>(vec2<f32>(-1.0,-1.0),vec2<f32>(3.0,-1.0),vec2<f32>(-1.0,3.0));
  return vec4<f32>(positions[index],0.0,1.0);
}
`;
export const RAY_WGSL=COMMON+`
fn intersect_box(ro: vec3<f32>, rd: vec3<f32>, v: Volume) -> vec2<f32> {
  let o=ro-v.centerField.xyz;
  let h=v.halfFrequency.xyz;
  var lo=0.0;
  var hi=u.originFar.w;
  for(var j=0u;j<3u;j=j+1u){
    if(abs(rd[j])<0.0000001){
      if(abs(o[j])>h[j]){return vec2<f32>(1.0,-1.0);}
    }else{
      let a=(-h[j]-o[j])/rd[j];
      let b=(h[j]-o[j])/rd[j];
      lo=max(lo,min(a,b));
      hi=min(hi,max(a,b));
    }
  }
  if(hi<=lo){return vec2<f32>(1.0,-1.0);}
  return vec2<f32>(lo,hi);
}
fn gyroid(q: vec3<f32>) -> f32 {return dot(sin(q),cos(q.yzx));}
fn modulation(q: vec3<f32>) -> f32 {
  return 0.5+0.5*sin(q.x*1.71+sin(q.z*1.13))*cos(q.y*1.91+sin(q.x*0.91));
}
fn ridge(x: f32, inner: f32, outer: f32) -> f32 {return 1.0-smoothstep(inner,outer,abs(x));}
// Analytic support hierarchy: outer AABB followed by conservative field-family support.
// The widened bounds only reject regions where the original density equation is exactly zero.
// Reference mode evaluates the original field on the identical sample lattice.
fn outside_support(p:vec3<f32>, field:u32)->bool{
  let r2=dot(p,p);
  let radial2=dot(p.xz,p.xz);
  switch field{
    case 0u:{return r2<0.404*0.404||r2>0.916*0.916;}
    case 5u:{return abs(p.y)>0.347||radial2<0.079*0.079||radial2>0.981*0.981;}
    case 7u:{return r2>0.961*0.961;}
    case 9u:{return abs(p.z)>0.621;}
    case 11u:{return abs(p.y)>0.411||radial2<0.239*0.239||radial2>0.881*0.881;}
    default:{return false;}
  }
}
fn field_density(world: vec3<f32>, v: Volume) -> f32 {
  let p=(world-v.centerField.xyz)/v.halfFrequency.xyz;
  let extent=max(abs(p.x),max(abs(p.y),abs(p.z)));
  if(extent>=1.0){return 0.0;}
  if(u.options.z>0.5&&outside_support(p,u32(v.centerField.w))){return 0.0;}
  let clock=u.upTime.w*v.shape.z+v.shape.w;
  let q=p*v.halfFrequency.w;
  let nested=modulation(q*2.37+vec3<f32>(0.0,clock*0.24,0.0));
  let r=length(p);
  let a=atan2(p.z,select(p.x,0.000001,abs(p.x)<0.000001&&abs(p.z)<0.000001));
  let radial=length(p.xz);
  var f=0.0;
  switch u32(v.centerField.w) {
    case 0u: {
      let shell=r-(0.66+0.075*sin(q.y+clock)*cos(q.x-q.z));
      f=ridge(shell,0.025,0.18)*(0.35+0.65*smoothstep(0.2,0.65,nested));
    }
    case 1u: {
      let cells=gyroid(q+vec3<f32>(0.15*sin(clock),0.0,0.15*cos(clock)));
      f=ridge(cells,0.055,0.31);
    }
    case 2u: {
      let facets=abs(fract(q*0.29+vec3<f32>(0.1,0.4,0.3))-0.5);
      let ridges=abs(max(facets.x,facets.z)-0.31)+0.32*facets.y;
      let bed=p.y+0.27*cos(q.x*0.7)*cos(q.z*0.7);
      f=ridge(ridges,0.015,0.19)*ridge(bed,0.27,0.91);
    }
    case 3u: {
      let bent=q.xz+vec2<f32>(sin(p.y*4.0+clock)*0.9,cos(p.y*3.0+clock*0.7)*0.8);
      f=ridge(length(sin(bent)),0.09,0.48)*(0.55+0.45*cos(q.y*0.4)*cos(q.y*0.4));
    }
    case 4u: {
      let shellZ=(r-0.82)/0.13;
      let shell=exp(-shellZ*shellZ);
      let layer=0.3+0.7*pow(0.5+0.5*sin(q.y*1.7+clock+cos(q.x)),2.0);
      f=shell*layer;
    }
    case 5u: {
      let arm=sin(a*3.0+radial*v.halfFrequency.w*1.9+clock+p.y*3.0);
      let torus=length(vec2<f32>(radial-0.53,p.y*1.3));
      f=ridge(arm,0.12,0.67)*ridge(torus,0.13,0.45);
    }
    case 6u: {
      let strata=sin(q.y*2.4+0.7*cos(q.x)*cos(q.z));
      let cavity=abs(gyroid(q*0.57+vec3<f32>(0.0,clock*0.05,0.0)));
      f=smoothstep(0.12,0.69,strata)*smoothstep(0.21,0.65,cavity);
    }
    case 7u: {
      let branching=sin(q.x)*sin(q.y)+sin(q.y)*sin(q.z)+sin(q.z)*sin(q.x);
      f=smoothstep(0.12,0.75,branching)*ridge(r,0.47,0.96);
    }
    case 8u: {
      let warp=0.72*sin(q.x*0.65+clock)+0.42*cos(q.z*0.73-clock*0.3);
      f=ridge(sin(q.y*1.6+warp),0.065,0.4)*(0.5+0.5*modulation(q*0.4));
    }
    case 9u: {
      let curtain=p.z-0.38*sin(q.x+clock)-0.09*sin(q.y*1.1);
      let strands=0.42+0.58*pow(0.5+0.5*cos(q.x*2.3),3.0);
      f=ridge(curtain,0.01,0.15)*strands*exp(-2.0*abs(p.y+0.2));
    }
    case 10u: {
      let cell=fract(q*0.27+0.5)-0.5;
      let radius=length(cell);
      f=ridge(radius-0.33,0.012,0.075)+0.35*ridge(r-0.73,0.013,0.09);
    }
    case 11u: {
      let ring=vec2<f32>(radial-0.56-0.16*cos(3.0*a+clock),p.y-0.25*sin(3.0*a+clock));
      f=ridge(length(ring),0.023,0.16);
    }
    default: {}
  }
  let erosion=mix(1.0,smoothstep(0.13,0.58,nested),v.shape.y);
  let detail=mix(1.0,0.45+0.55*nested,v.shape.x);
  return clamp(f*erosion*detail*smoothstep(0.0,0.14,1.0-extent),0.0,1.0)*v.colorDensity.w;
}
fn film_color(world:vec3<f32>, rd:vec3<f32>, v:Volume) -> vec3<f32> {
  // Deliberately artistic three-channel interference cue, not a spectral thin-film solution.
  if(v.optical.w<=0.0){return v.colorDensity.xyz;}
  let p=(world-v.centerField.xyz)/v.halfFrequency.xyz;
  let view=abs(dot(p/max(length(p),0.0001),rd));
  let phase=9.0*length(p)+3.0*view+v.shape.w;
  let band=0.58+0.42*cos(vec3<f32>(phase)+vec3<f32>(0.0,2.094395,4.18879));
  return v.colorDensity.xyz*mix(vec3<f32>(1.0),band,clamp(v.optical.w,0.0,1.0));
}
fn background(rd:vec3<f32>) -> vec3<f32> {
  return mix(vec3<f32>(0.008,0.013,0.026),vec3<f32>(0.033,0.048,0.085),clamp(rd.y*0.5+0.5,0.0,1.0));
}
@fragment fn ray_main(@builtin(position) pixel:vec4<f32>)->@location(0) vec4<f32>{
  let ndc=vec2<f32>(pixel.x/u.viewport.x*2.0-1.0,1.0-pixel.y/u.viewport.y*2.0);
  let rd=normalize(u.forwardFov.xyz+u.rightAspect.xyz*ndc.x*u.rightAspect.w*u.forwardFov.w+u.upTime.xyz*ndc.y*u.forwardFov.w);
  let ro=u.originFar.xyz;
  let count=min(4u,u32(u.options.y));
  var hit:array<vec2<f32>,4>;
  var t0=u.originFar.w;
  var t1=0.0;
  for(var j=0u;j<count;j=j+1u){
    hit[j]=intersect_box(ro,rd,u.volumes[j]);
    if(hit[j].y>hit[j].x){t0=min(t0,hit[j].x);t1=max(t1,hit[j].y);}
  }
  if(t1<=t0){return vec4<f32>(background(rd),0.0);}
  let steps=clamp(u32(u.options.x),16u,160u);
  let ds=(t1-t0)/f32(steps);
  var light=vec3<f32>(0.0);
  var trans=vec3<f32>(1.0);
  var depthMoment=0.0;
  var depthWeight=0.0;
  let sun=normalize(vec3<f32>(0.6,0.9,0.35));
  let g=0.35;
  let phase=(1.0-g*g)/pow(max(0.1,1.0+g*g-2.0*g*dot(rd,sun)),1.5);
  var i=0u;
  loop{
    if(i>=steps){break;}
    let t=t0+(f32(i)+0.5)*ds;
    var insideVolume=false;
    var nextEntry=u.originFar.w+1.0;
    for(var j=0u;j<count;j=j+1u){
      let h=hit[j];
      if(h.y>h.x){
        if(t>=h.x&&t<=h.y){insideVolume=true;}
        if(h.x>t){nextEntry=min(nextEntry,h.x);}
      }
    }
    // Jump only across intervals with no AABB on the unchanged midpoint lattice.
    // One sample of conservative slack protects floating-point boundary rounding.
    if(!insideVolume && u.options.z>0.5){
      if(nextEntry>u.originFar.w){break;}
      let nextIndex=u32(max(0.0,floor((nextEntry-t0)/ds-0.5)-1.0));
      i=max(i+1u,nextIndex);
      continue;
    }
    let world=ro+rd*t;
    var sigma=vec3<f32>(0.0);
    var source=vec3<f32>(0.0);
    for(var j=0u;j<count;j=j+1u){
      let h=hit[j];
      if(h.y<=h.x||t<h.x||t>h.y){continue;}
      let v=u.volumes[j];
      let rho=field_density(world,v);
      if(rho<=0.000001){continue;}
      let c=v.colorDensity.xyz;
      let col=film_color(world,rd,v);
      let absorption=v.optical.y*(vec3<f32>(1.18)-0.72*c);
      let scatter=v.optical.z*0.40;
      sigma+=rho*(absorption+vec3<f32>(scatter));
      // Single local probe is an artistic, directional self-shadow approximation.
      // It does not account for other volumes or multiple scattering.
      var shadow=1.0;
      if(scatter>0.0){let probe=field_density(world+sun*0.32,v);shadow=exp(-0.32*probe*(v.optical.y+scatter));}
      source+=rho*col*(v.optical.x+scatter*phase*shadow*0.55);
    }
    let tau=sigma*ds;
    let stepT=exp(-tau);
    let exact=(vec3<f32>(1.0)-stepT)/max(sigma,vec3<f32>(0.0000001));
    let series=ds*(vec3<f32>(1.0)-0.5*tau+tau*tau/6.0);
    let weight=select(exact,series,tau<vec3<f32>(0.001));
    light+=trans*source*weight;
    let dw=dot(trans*(vec3<f32>(1.0)-stepT),vec3<f32>(0.3333333));
    depthMoment+=t*dw;
    depthWeight+=dw;
    trans*=stepT;
    // No early transmittance cutoff: matched mode retains the same integration lattice.
    i+=1u;
  }
  let hdr=light+trans*background(rd);
  let depth=select(0.0,clamp(depthMoment/max(depthWeight,0.000001)/64.0,0.0,1.0),depthWeight>0.000001);
  return vec4<f32>(min(hdr,vec3<f32>(60000.0)),depth);
}
`;
export const POST_WGSL=COMMON+`
@group(0) @binding(1) var image: texture_2d<f32>;
fn prism(c:vec3<f32>,depth:f32)->vec3<f32>{
  let phase=depth*35.0+u.viewport.z*0.55;
  let band=vec3<f32>(1.0)+0.32*cos(vec3<f32>(phase)+vec3<f32>(0.0,2.094395,4.18879));
  return c*mix(vec3<f32>(1.0),band,u.viewport.w*smoothstep(0.0,0.025,depth));
}
fn tone(c:vec3<f32>)->vec3<f32>{return vec3<f32>(1.0)-exp(-max(c,vec3<f32>(0.0))*u.options.w);}
@fragment fn post_main(@builtin(position) pixel:vec4<f32>)->@location(0) vec4<f32>{
  let raw=textureLoad(image,vec2<i32>(pixel.xy),0);
  var c=raw.rgb;
  if(u.effects.y<0.5){c=tone(prism(c,raw.a));}
  else{c=prism(tone(c),raw.a);}
  let p=(pixel.xy/u.viewport.xy)*2.0-1.0;
  c*=1.0-u.effects.x*clamp(dot(p,p)*0.5,0.0,1.0);
  return vec4<f32>(pow(clamp(c,vec3<f32>(0.0),vec3<f32>(1.0)),vec3<f32>(1.0/2.2)),1.0);
}
`;
