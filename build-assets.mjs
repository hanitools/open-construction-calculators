// Deterministically fingerprint the dependency-free browser modules.
// Existing generated files remain valid for older cached HTML documents.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {staticEntries,staticDirectoryHTML} from './static-directory.mjs';
const root=new URL('./',import.meta.url),check=process.argv.includes('--check');
const nameToUrl=name=>new URL(name,root);
const read=name=>readFile(nameToUrl(name),'utf8');
async function put(name,content){
 if(check){if(await read(name)!==content)throw new Error('Stale generated file: '+name)}
 else await writeFile(nameToUrl(name),content);
}
const hashed=(base,content)=>base+'-oss-'+createHash('sha256').update(content).digest('hex').slice(0,12)+'.js';
async function bundle(base,file,replacements={}){
 let content=await read(file);
 for(const [from,to]of Object.entries(replacements)){
  if(!content.includes(from))throw new Error('Expected import missing: '+from);
  content=content.split(from).join(to);
 }
 const name=hashed(base,content);await put(name,content);return name;
}
async function html(file,script){
 const content=await read(file);const pattern=/<script type="module" src="\.\/(?!register-offline\.js")[\w-]+\.js"><\/script>/g;
 if([...content.matchAll(pattern)].length!==1)throw new Error('Expected one module entry: '+file);
 let updated=content.replace(pattern,'<script type="module" src="./'+script+'"></script>');
 if(file==='index.html'){const entries=staticEntries(await read('demo.js'));const marker=/<!--static-directory:start-->[\s\S]*?<!--static-directory:end-->/;if(!marker.test(updated))throw Error('Static directory marker missing');updated=updated.replace(marker,'<!--static-directory:start-->\n'+staticDirectoryHTML(entries)+'\n<!--static-directory:end-->');updated=updated.replace(/(<span id="matches" aria-live="polite">)[^<]*(<\/span>)/,'$1'+entries.length+' Rechner$2');}
 await put(file,updated);
}
const library=await bundle('index','index.js');
const supplier=await bundle('supplier-costs','supplier-costs.js');
const thermal=await bundle('thermal-layers','thermal-layers.js');
const cut=await bundle('timber-cut','timber-cut.js');
const material=await bundle('material-list','material-list.js');
const joinery=await bundle('studio-joinery','studio-joinery.js');
await html('hani-plan-holzverbindungen.html',await bundle('studio-joinery-demo','studio-joinery-demo.js',{'./studio-joinery.js':'./'+joinery,'./supplier-costs.js':'./'+supplier}));
const sheet=await bundle('studio-sheet-cut','studio-sheet-cut.js');
await html('hani-plan-plattenzuschnitt.html',await bundle('studio-sheet-cut-demo','studio-sheet-cut-demo.js',{'./studio-sheet-cut.js':'./'+sheet,'./material-list.js':'./'+material,'./supplier-costs.js':'./'+supplier}));
const cabinet=await bundle('studio-cabinet','studio-cabinet.js');
await html('hani-plan-schrank.html',await bundle('studio-cabinet-demo','studio-cabinet-demo.js',{'./studio-sheet-cut.js':'./'+sheet,'./studio-cabinet.js':'./'+cabinet,'./material-list.js':'./'+material,'./supplier-costs.js':'./'+supplier}));
const wall=await bundle('studio-wall','studio-wall.js',{'./thermal-layers.js':'./'+thermal});
await html('hani-plan-wandaufbau.html',await bundle('studio-wall-demo','studio-wall-demo.js',{'./studio-wall.js':'./'+wall,'./material-list.js':'./'+material,'./supplier-costs.js':'./'+supplier}));
const frame=await bundle('timber-frame','timber-frame.js');
const roof=await bundle('studio-roof','studio-roof.js');
const carport=await bundle('studio-carport','studio-carport.js',{'./studio-roof.js':'./'+roof});
const workflow=await bundle('studio-carport-workflow','studio-carport-workflow.js',{'./studio-carport.js':'./'+carport});
await html('hani-plan-carport-assistent.html',await bundle('studio-carport-workflow-demo','studio-carport-workflow-demo.js',{'./studio-carport-workflow.js':'./'+workflow,'./studio-carport.js':'./'+carport,'./supplier-costs.js':'./'+supplier}));
await html('hani-plan-carport.html',await bundle('studio-carport-demo','studio-carport-demo.js',{'./studio-carport-workflow.js':'./'+workflow,'./studio-carport.js':'./'+carport,'./material-list.js':'./'+material,'./supplier-costs.js':'./'+supplier}));
await html('hani-plan-dachstudio.html',await bundle('studio-roof-demo','studio-roof-demo.js',{'./studio-roof.js':'./'+roof,'./material-list.js':'./'+material,'./supplier-costs.js':'./'+supplier}));
await html('hani-plan-holzrahmen.html',await bundle('timber-frame-demo','timber-frame-demo.js',{'./studio-wall.js':'./'+wall,'./timber-frame.js':'./'+frame,'./material-list.js':'./'+material,'./supplier-costs.js':'./'+supplier}));
const visuals=await bundle('estimate-visuals','estimate-visuals.js');
const plan=await bundle('hani-plan-model','hani-plan-model.js');
const sketch=await bundle('hani-plan-sketch','hani-plan-sketch.js',{'./hani-plan-model.js':'./'+plan});
await html('hani-plan-grundriss.html',await bundle('hani-plan-sketch-demo','hani-plan-sketch-demo.js',{'./hani-plan-sketch.js':'./'+sketch,'./hani-plan-model.js':'./'+plan}));
const cost=await bundle('hani-plan-cost','hani-plan-cost.js',{'./hani-plan-model.js':'./'+plan});
const hoai=await bundle('hani-plan-hoai','hani-plan-hoai.js',{'./hani-plan-model.js':'./'+plan});
await html('hani-plan-hoai.html',await bundle('hani-plan-hoai-demo','hani-plan-hoai-demo.js',{'./hani-plan-hoai.js':'./'+hoai,'./supplier-costs.js':'./'+supplier}));
await html('hani-plan-kosten.html',await bundle('hani-plan-cost-demo','hani-plan-cost-demo.js',{'./hani-plan-hoai.js':'./'+hoai,'./hani-plan-cost.js':'./'+cost,'./hani-plan-model.js':'./'+plan,'./supplier-costs.js':'./'+supplier}));
const zoning=await bundle('hani-plan-zoning','hani-plan-zoning.js',{'./hani-plan-model.js':'./'+plan});
const stair=await bundle('hani-plan-stair','hani-plan-stair.js',{'./hani-plan-model.js':'./'+plan});
await html('hani-plan-treppe.html',await bundle('hani-plan-stair-demo','hani-plan-stair-demo.js',{'./hani-plan-stair.js':'./'+stair,'./supplier-costs.js':'./'+supplier}));
await html('hani-plan-grz.html',await bundle('hani-plan-grz-demo','hani-plan-grz-demo.js',{'./hani-plan-zoning.js':'./'+zoning,'./supplier-costs.js':'./'+supplier}));
await html('hani-plan-flaechen.html',await bundle('hani-plan-areas-demo','hani-plan-areas-demo.js',{'./hani-plan-sketch.js':'./'+sketch,'./hani-plan-model.js':'./'+plan,'./hani-plan-cost.js':'./'+cost,'./supplier-costs.js':'./'+supplier}));
await html('index.html',await bundle('demo','demo.js',{"./index.js":"./"+library,"./estimate-visuals.js":"./"+visuals,"./material-list.js":"./"+material}));
await html('kostenvergleich.html',await bundle('supplier-demo','supplier-demo.js',{"./supplier-costs.js":"./"+supplier,"./material-list.js":"./"+material}));
await html('schichten-uwert.html',await bundle('thermal-demo','thermal-demo.js',{"./studio-wall.js":"./"+wall,"./thermal-layers.js":"./"+thermal,"./supplier-costs.js":"./"+supplier}));
await html('materialliste.html',await bundle('material-demo','material-demo.js',{'./material-list.js':'./'+material,'./supplier-costs.js':'./'+supplier}));
await html('holz-zuschnitt.html',await bundle('timber-cut-demo','timber-cut-demo.js',{'./studio-carport.js':'./'+carport,'./studio-roof.js':'./'+roof,'./timber-frame.js':'./'+frame,'./timber-cut.js':'./'+cut,'./supplier-costs.js':'./'+supplier,'./material-list.js':'./'+material}));
const binder=await bundle('studio-projects','studio-projects.js',{'./studio-carport-workflow.js':'./'+workflow,'./hani-plan-model.js':'./'+plan,'./hani-plan-sketch.js':'./'+sketch,'./hani-plan-zoning.js':'./'+zoning,'./hani-plan-stair.js':'./'+stair,'./hani-plan-cost.js':'./'+cost,'./hani-plan-hoai.js':'./'+hoai,'./timber-frame.js':'./'+frame,'./studio-roof.js':'./'+roof,'./studio-carport.js':'./'+carport,'./studio-wall.js':'./'+wall,'./studio-cabinet.js':'./'+cabinet,'./studio-sheet-cut.js':'./'+sheet,'./studio-joinery.js':'./'+joinery,'./timber-cut.js':'./'+cut,'./thermal-layers.js':'./'+thermal,'./material-list.js':'./'+material});
await html('hani-plan-studio.html',await bundle('studio-projects-demo','studio-projects-demo.js',{'./studio-projects.js':'./'+binder}));
console.log(check?'Browser assets verified':'Browser assets generated');
