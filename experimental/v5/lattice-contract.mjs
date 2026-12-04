function latticeCase(intervals,steps){
  const t0=Math.min(...intervals.map(h=>h[0])),t1=Math.max(...intervals.map(h=>h[1])),ds=(t1-t0)/steps;
  const covered=t=>intervals.some(h=>t>=h[0]&&t<=h[1]);
  const all=[];for(let i=0;i<steps;i++)if(covered(t0+(i+.5)*ds))all.push(i);
  const optimized=[];let visited=0;
  for(let i=0;i<steps;){visited++;const t=t0+(i+.5)*ds;if(covered(t)){optimized.push(i);i++;continue;}
    const future=intervals.map(h=>h[0]).filter(x=>x>t);if(!future.length)break;
    i=Math.max(i+1,Math.max(0,Math.floor((Math.min(...future)-t0)/ds-.5)-1));
  }
  return {equal:all.length===optimized.length&&all.every((x,i)=>x===optimized[i]),visited,steps};
}
function sweep(){
  let seed=784375;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let cases=0,visits=0,reference=0,failures=0;
  for(let i=0;i<10000;i++){
    const intervals=Array.from({length:1+Math.floor(rnd()*4)},()=>{const lo=rnd()*100;return [lo,lo+.001+rnd()*10];});
    const r=latticeCase(intervals,16+Math.floor(rnd()*145));cases++;visits+=r.visited;reference+=r.steps;if(!r.equal)failures++;
  }
  return {cases,failures,visits,reference};
}
const r=sweep();console.log(JSON.stringify(r,null,2));if(r.failures)process.exitCode=1;
