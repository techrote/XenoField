import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),port=Number(process.env.PORT||8080),smoke=process.argv.includes('--smoke'),noOpen=smoke||process.argv.includes('--no-open');
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be 1–65535');
const base='http://127.0.0.1:'+port+'/',entry=process.argv.includes('--standalone')?'experimental/v5/':'experimental/v5/host.html';
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),OPEN:'0'},stdio:['ignore','pipe','pipe']});
let ready=false,buf='',testResult=null,stopping=false;
const stop=()=>{stopping=true;server.kill();};
const timeout=setTimeout(()=>{if(!ready){console.error('Server readiness timed out');testResult=1;stop();}},15000);
server.stdout.on('data',async data=>{process.stdout.write(data);buf+=data.toString();if(ready||!buf.includes(base))return;ready=true;clearTimeout(timeout);
  console.log('V5 entry: '+base+entry);
  if(smoke){try{for(const p of ['', 'experimental/v5/', 'experimental/v5/host.html','experimental/v5/qualify.html','experimental/v5/owner.html','experimental/v5/shaders.js']){const response=await fetch(base+p);if(!response.ok||(await response.text()).length<100)throw Error('Missing runtime '+p);console.log('PASS '+p);}testResult=0;}catch(e){console.error(e);testResult=1;}stop();}
  else if(!noOpen){const [cmd,args]=process.platform==='win32'?['cmd.exe',['/d','/c','start','',base+entry]]:process.platform==='darwin'?['open',[base+entry]]:['xdg-open',[base+entry]];const b=spawn(cmd,args,{stdio:'ignore',detached:true});b.on('error',()=>console.log('Open '+base+entry+' manually.'));b.unref();}
});
server.stderr.pipe(process.stderr);
server.on('error',e=>{clearTimeout(timeout);console.error(e);process.exitCode=1;});
server.on('exit',(code,signal)=>{clearTimeout(timeout);process.exitCode=testResult??(stopping?0:(code??1));});
process.on('SIGINT',stop);process.on('SIGTERM',stop);
