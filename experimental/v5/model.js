// XenoField V5 experimental / independent schema; legacy source is untouched.
export const MAX_VOLUMES=4, BUDGET=805306368, MAX_PIXELS=2073600, FLOATS=112;
export const FIELD_NAMES=[
  "Eroded hollow shell",
  "Gyroid membranes",
  "Faceted crystal ridges",
  "Bent filament lattice",
  "Stratified atmosphere",
  "Spiral vortex",
  "Cavernous strata",
  "Porous coral",
  "Ribbon dunes",
  "Auroral curtain",
  "Nested vesicles",
  "Luminous knot"
];
export const GALLERY=[
  {
    "name": "Spectral Abyss",
    "description": "Eroded hollow shell surrounding illuminated mineral strata.",
    "volumes": [
      {
        "field": 0,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          5,
          4,
          5
        ],
        "color": [
          0.18,
          0.65,
          1
        ],
        "density": 1.7,
        "frequency": 4,
        "optical": [
          0.7,
          1.2,
          0.45,
          0.55
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 6,
        "center": [
          0,
          -1.7,
          0
        ],
        "half": [
          4,
          1.5,
          4
        ],
        "color": [
          0.9,
          0.3,
          0.13
        ],
        "density": 1.1,
        "frequency": 6,
        "optical": [
          1.3,
          0.8,
          0.15,
          0.3
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.22,
      "distance": 10,
      "target": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Cellular Nebula",
    "description": "Overlapping gyroid membranes and nested vesicles.",
    "volumes": [
      {
        "field": 1,
        "center": [
          -1,
          0,
          0
        ],
        "half": [
          4,
          3,
          3
        ],
        "color": [
          0.24,
          0.75,
          1
        ],
        "density": 1.4,
        "frequency": 7,
        "optical": [
          1.5,
          0.9,
          0.1,
          0.6
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 10,
        "center": [
          2,
          0,
          0
        ],
        "half": [
          2,
          2,
          2
        ],
        "color": [
          0.95,
          0.2,
          0.53
        ],
        "density": 1.2,
        "frequency": 5,
        "optical": [
          1.1,
          0.6,
          0.25,
          0.9
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.18,
      "distance": 10,
      "target": [
        0.2,
        0,
        0
      ]
    }
  },
  {
    "name": "The Crystal Sea",
    "description": "Faceted ridges below a thin, moving optical atmosphere.",
    "volumes": [
      {
        "field": 2,
        "center": [
          0,
          -1.8,
          0
        ],
        "half": [
          5,
          1.7,
          5
        ],
        "color": [
          0.12,
          0.85,
          0.87
        ],
        "density": 2,
        "frequency": 9,
        "optical": [
          0.7,
          1,
          0.6,
          0.8
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 4,
        "center": [
          0,
          1,
          0
        ],
        "half": [
          5,
          2.6,
          5
        ],
        "color": [
          0.65,
          0.45,
          1
        ],
        "density": 0.55,
        "frequency": 3,
        "optical": [
          0.25,
          0.9,
          0.65,
          0.1
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.12,
      "distance": 9,
      "target": [
        0,
        -0.5,
        0
      ]
    }
  },
  {
    "name": "Filament Cathedral",
    "description": "Curved vertical strands with a dense illuminated nave.",
    "volumes": [
      {
        "field": 3,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          4,
          5,
          4
        ],
        "color": [
          0.95,
          0.64,
          0.18
        ],
        "density": 2.4,
        "frequency": 9,
        "optical": [
          2,
          0.9,
          0.2,
          0.25
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 3,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          1.8,
          5,
          1.8
        ],
        "color": [
          0.16,
          0.68,
          1
        ],
        "density": 1.1,
        "frequency": 5,
        "optical": [
          1.2,
          0.8,
          0.2,
          0.5
        ],
        "detail": 0.8,
        "erosion": 0.2,
        "speed": -0.1,
        "phase": 2
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.14,
      "distance": 10,
      "target": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Biomorphic Planet",
    "description": "Porous organic spheroid and concentric atmospheric shell.",
    "volumes": [
      {
        "field": 7,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          3.8,
          3.8,
          3.8
        ],
        "color": [
          0.3,
          1,
          0.48
        ],
        "density": 2,
        "frequency": 6,
        "optical": [
          0.45,
          1.3,
          0.65,
          0.25
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 4,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          5,
          5,
          5
        ],
        "color": [
          0.12,
          0.45,
          0.95
        ],
        "density": 0.65,
        "frequency": 4,
        "optical": [
          0.4,
          0.9,
          0.9,
          0.3
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.22,
      "distance": 9,
      "target": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Prismatic Storm",
    "description": "Counter-rotating spiral fields with contrasting absorption.",
    "volumes": [
      {
        "field": 5,
        "center": [
          -1,
          0,
          0
        ],
        "half": [
          4,
          3,
          4
        ],
        "color": [
          0.8,
          0.15,
          1
        ],
        "density": 1.4,
        "frequency": 8,
        "optical": [
          1.2,
          0.9,
          0.4,
          0.9
        ],
        "detail": 0.7,
        "erosion": 0.3,
        "speed": 0.3,
        "phase": 0
      },
      {
        "field": 5,
        "center": [
          1.5,
          0.4,
          0
        ],
        "half": [
          3,
          2,
          3
        ],
        "color": [
          0.18,
          0.95,
          0.82
        ],
        "density": 1.2,
        "frequency": 5,
        "optical": [
          1,
          0.7,
          0.3,
          0.7
        ],
        "detail": 0.4,
        "erosion": 0.2,
        "speed": -0.25,
        "phase": 3
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.3,
      "distance": 7.5,
      "target": [
        0.2,
        0,
        0
      ]
    }
  },
  {
    "name": "Obsidian Escarpment",
    "description": "Long, horizontally stratified slabs interrupted by voids.",
    "volumes": [
      {
        "field": 6,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          6,
          3,
          4
        ],
        "color": [
          0.65,
          0.22,
          0.11
        ],
        "density": 2.2,
        "frequency": 8,
        "optical": [
          0.25,
          1.6,
          0.65,
          0.25
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 8,
        "center": [
          0,
          2,
          0
        ],
        "half": [
          5,
          1,
          4
        ],
        "color": [
          0.22,
          0.6,
          1
        ],
        "density": 0.8,
        "frequency": 5,
        "optical": [
          0.85,
          0.7,
          0.3,
          0.2
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.13,
      "distance": 10,
      "target": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Coral Reliquary",
    "description": "Eroded branching porous matter surrounding a radiant cavity.",
    "volumes": [
      {
        "field": 7,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          4,
          4,
          4
        ],
        "color": [
          0.94,
          0.35,
          0.21
        ],
        "density": 2.2,
        "frequency": 8,
        "optical": [
          0.7,
          1.1,
          0.5,
          0.6
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 0,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          2,
          2,
          2
        ],
        "color": [
          0.2,
          0.75,
          1
        ],
        "density": 0.9,
        "frequency": 4,
        "optical": [
          2,
          0.8,
          0.1,
          0.3
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.24,
      "distance": 8,
      "target": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Chromatic Dunes",
    "description": "Warped stacked sheets crossing a lower crystalline basin.",
    "volumes": [
      {
        "field": 8,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          5,
          3,
          5
        ],
        "color": [
          0.95,
          0.55,
          0.15
        ],
        "density": 1.4,
        "frequency": 7,
        "optical": [
          0.8,
          0.8,
          0.5,
          0.7
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 2,
        "center": [
          0,
          -2,
          0
        ],
        "half": [
          4,
          1.3,
          4
        ],
        "color": [
          0.2,
          0.65,
          0.95
        ],
        "density": 1,
        "frequency": 5,
        "optical": [
          0.4,
          1,
          0.6,
          0.5
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.18,
      "distance": 9,
      "target": [
        0,
        -0.4,
        0
      ]
    }
  },
  {
    "name": "Polar Choir",
    "description": "Curtain-like emission across a diffuse atmospheric envelope.",
    "volumes": [
      {
        "field": 9,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          6,
          4,
          3
        ],
        "color": [
          0.12,
          1,
          0.5
        ],
        "density": 1.4,
        "frequency": 6,
        "optical": [
          2,
          0.65,
          0.2,
          0.3
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 4,
        "center": [
          0,
          -1,
          0
        ],
        "half": [
          6,
          3,
          4
        ],
        "color": [
          0.2,
          0.35,
          0.9
        ],
        "density": 0.35,
        "frequency": 2,
        "optical": [
          0.2,
          0.8,
          0.8,
          0
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.12,
      "distance": 8,
      "target": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Vesicle Archipelago",
    "description": "Repeated hollow spherical chambers at three distinct world locations.",
    "volumes": [
      {
        "field": 10,
        "center": [
          -3,
          0,
          0
        ],
        "half": [
          2.5,
          3,
          3
        ],
        "color": [
          0.95,
          0.25,
          0.4
        ],
        "density": 1.4,
        "frequency": 4,
        "optical": [
          1,
          0.9,
          0.2,
          0.7
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 10,
        "center": [
          2,
          0.5,
          0
        ],
        "half": [
          3,
          3,
          3
        ],
        "color": [
          0.2,
          0.8,
          1
        ],
        "density": 1.2,
        "frequency": 6,
        "optical": [
          0.8,
          0.7,
          0.25,
          0.5
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 10,
        "center": [
          0,
          -2,
          2
        ],
        "half": [
          2,
          1.5,
          2
        ],
        "color": [
          0.65,
          0.95,
          0.2
        ],
        "density": 1.2,
        "frequency": 5,
        "optical": [
          0.8,
          0.8,
          0.2,
          0.4
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.22,
      "distance": 10,
      "target": [
        0,
        0,
        0
      ]
    }
  },
  {
    "name": "Knotted Light",
    "description": "Twisted periodic ring channels intersect a sparse filament lattice.",
    "volumes": [
      {
        "field": 11,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          4,
          4,
          4
        ],
        "color": [
          0.7,
          0.35,
          1
        ],
        "density": 2.1,
        "frequency": 5,
        "optical": [
          1.9,
          0.8,
          0.2,
          0.75
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      },
      {
        "field": 3,
        "center": [
          0,
          0,
          0
        ],
        "half": [
          3.2,
          3.2,
          3.2
        ],
        "color": [
          0.15,
          0.9,
          0.8
        ],
        "density": 0.7,
        "frequency": 7,
        "optical": [
          0.8,
          0.8,
          0.15,
          0.4
        ],
        "detail": 0.5,
        "erosion": 0.25,
        "speed": 0.1,
        "phase": 0
      }
    ],
    "camera": {
      "yaw": 0.6,
      "pitch": 0.23,
      "distance": 7.5,
      "target": [
        0,
        0,
        0
      ]
    }
  }
];
export function finite(x,lo,hi,label) {
  if(typeof x!=="number" || !Number.isFinite(x) || x<lo || x>hi) throw new RangeError(label+" outside ["+lo+", "+hi+"]");
  return x;
}

export function vector(v,n,lo,hi,label) {
  if(!Array.isArray(v)||v.length!==n) throw new TypeError(label+" must have "+n+" components");
  return v.map((x,i)=>finite(x,lo,hi,label+"["+i+"]"));
}

export function validateVolume(v) {
  if(!v || typeof v!=="object") throw new TypeError("volume object required");
  const field=finite(v.field,0,FIELD_NAMES.length-1,"field");
  if(!Number.isInteger(field)) throw new RangeError("field must be integral");
  return {field,center:vector(v.center,3,-32,32,"center"),half:vector(v.half,3,.1,16,"half"),color:vector(v.color,3,0,1,"color"),
    density:finite(v.density,0,8,"density"),frequency:finite(v.frequency,.25,24,"frequency"),optical:vector(v.optical,4,0,4,"optical"),
    detail:finite(v.detail,0,1,"detail"),erosion:finite(v.erosion,0,1,"erosion"),speed:finite(v.speed,-2,2,"speed"),phase:finite(v.phase,-100,100,"phase")};
}

export function defaultState(index=0) {
  const g=GALLERY[index]; if(!g) throw new RangeError("unknown composition");
  return validateState({schema:1,volumes:g.volumes, ...g.camera,steps:96,scale:.75,exposure:1.2,prism:.15,vignette:.25,order:0,fieldRate:1,effectRate:1,orbitRate:.07,skip:true});
}

export function validateState(s) {
  if(!s||s.schema!==1) throw new TypeError("unsupported spectral-world schema");
  if(!Array.isArray(s.volumes)||s.volumes.length>MAX_VOLUMES) throw new RangeError("zero to four volumes required");
  const steps=finite(s.steps,16,160,"steps"),order=finite(s.order,0,1,"order");
  if(!Number.isInteger(steps)||!Number.isInteger(order)||typeof s.skip!=="boolean") throw new TypeError("invalid discrete setting");
  return {schema:1,volumes:s.volumes.map(validateVolume),yaw:finite(s.yaw,-Math.PI,Math.PI,"yaw"),pitch:finite(s.pitch,-1.5,1.5,"pitch"),distance:finite(s.distance,.25,64,"distance"),target:vector(s.target,3,-32,32,"target"),steps,scale:finite(s.scale,.25,1,"scale"),exposure:finite(s.exposure,.1,8,"exposure"),prism:finite(s.prism,0,1,"prism"),vignette:finite(s.vignette,0,1,"vignette"),order,fieldRate:finite(s.fieldRate,-2,2,"fieldRate"),effectRate:finite(s.effectRate,-2,2,"effectRate"),orbitRate:finite(s.orbitRate,-.5,.5,"orbitRate"),skip:s.skip};
}

export function allocation(width,height,dpr,scale,limit=8192) {
  [width,height,dpr,scale,limit].forEach((x,i)=>finite(x,i===3?.25:1,i===3?1:65536,"extent input"));
  const w=width*Math.min(dpr,2)*scale,h=height*Math.min(dpr,2)*scale;
  const factor=Math.min(1,Math.sqrt(MAX_PIXELS/(w*h)),limit/Math.max(w,h));
  const actualWidth=Math.max(1,Math.floor(w*factor)),actualHeight=Math.max(1,Math.floor(h*factor));
  const bytes=actualWidth*actualHeight*12; // RGBA16F intermediate + nominal 4 B/px presentation; driver overhead excluded
  if(bytes>BUDGET) throw new RangeError("texture budget exceeded");
  return {width:actualWidth,height:actualHeight,bytes,budget:BUDGET,requestedWidth:Math.ceil(w),requestedHeight:Math.ceil(h)};
}

export function rayBox(origin,direction,center,half) {
  let lo=0,hi=128;
  for(let axis=0;axis<3;axis++){
    const x=origin[axis]-center[axis],d=direction[axis],h=half[axis];
    if(Math.abs(d)<1e-7){if(Math.abs(x)>h)return null;continue;}
    const a=(-h-x)/d,b=(h-x)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    if(hi<=lo)return null;
  }
  return [lo,hi];
}

export function integrateStep(radiance,transmittance,extinction,source,ds) {
  return {radiance:radiance.map((v,i)=>{const k=extinction[i],f=k*ds;return v+transmittance[i]*source[i]*(k>1e-7?-Math.expm1(-f)/k:ds);}),
    transmittance:transmittance.map((v,i)=>v*Math.exp(-extinction[i]*ds))};
}

export function wrapAngle(a){return Math.atan2(Math.sin(a),Math.cos(a));}

export function packUniform(state,width,height,fieldTime,effectTime) {
  const s=validateState(state),a=new Float32Array(FLOATS);
  const cy=Math.cos(s.yaw),sy=Math.sin(s.yaw),cp=Math.cos(s.pitch),sp=Math.sin(s.pitch);
  const back=[sy*cp,sp,cy*cp],right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp];
  a.set([...s.target.map((x,i)=>x+back[i]*s.distance),128],0);
  a.set([...back.map(x=>-x),.577350269],4);
  a.set([...right,width/height],8);
  a.set([...up,finite(fieldTime,-1e6,1e6,"field clock")],12);
  a.set([s.steps,s.volumes.length,s.skip?1:0,s.exposure],16);
  a.set([width,height,finite(effectTime,-1e6,1e6,"effect clock"),s.prism],20);
  a.set([s.vignette,s.order,0,0],24);
  s.volumes.forEach((v,i)=>{let o=32+i*20;a.set([...v.center,v.field],o);a.set([...v.half,v.frequency],o+4);a.set([...v.color,v.density],o+8);a.set(v.optical,o+12);a.set([v.detail,v.erosion,v.speed,v.phase],o+16);});
  return a;
}
