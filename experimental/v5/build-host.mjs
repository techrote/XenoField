import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
function once(s,a,b){if(s.split(a).length!==2)throw Error('Derived host anchor mismatch: '+a);return s.replace(a,b);}
export function derive(html,main,assets){
  html=once(html,'<head>','<head>\n  <base href="../../">');
  html=once(html,'ABYSSAL · XENOFIELD 4.4b','XENOFIELD V5 · INTEGRATED EXPERIMENT');
  html=once(html,'src="src/main.js"','src="experimental/v5/host-main.js"');
  main=main.replace(/from '\.\//g,"from '../../src/");
  main=once(main,"from '../../src/environment/assets.js'","from './host-assets.js'");
  main=once(main,'new StateStore()',"new StateStore({getItem:k=>localStorage.getItem('xenofield-v5-host:'+k),setItem:(k,v)=>localStorage.setItem('xenofield-v5-host:'+k,v)})");
  main="import {installHostBridge,mountHostPanel} from './host.js';\ninstallHostBridge();\n"+main;
  main=once(main,'const app=new XenofieldApp();app.start()', 'const app=new XenofieldApp();mountHostPanel();app.start()');
  assets=once(assets,"indexedDB.open('xenofield-environment',1)","indexedDB.open('xenofield-v5-environment',1)");
  const header='// Generated from exact V4.4b source. Rebuild with node experimental/v5/build-host.mjs.\n';
  return {'host.html':html,'host-main.js':header+main,'host-assets.js':header+assets};
}
const files=derive(...['index.html','src/main.js','src/environment/assets.js'].map(p=>fs.readFileSync(path.join(root,p),'utf8')));
for(const [name,content] of Object.entries(files)){
  const target=path.join(here,name);
  if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==content)throw Error(name+' differs from derived source');}
  else fs.writeFileSync(target,content);
}
