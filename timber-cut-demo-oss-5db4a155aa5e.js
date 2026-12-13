import {CARPORT_CUT_TRANSFER_KEY} from './studio-carport-oss-6b8835aeab37.js';
import {ROOF_CUT_TRANSFER_KEY} from './studio-roof-oss-e7ed60a0654e.js';
import {FRAME_CUT_TRANSFER_KEY} from './timber-frame-oss-c1cb04617360.js';
import {planTimberCuts,cutProject,readCutProject,MAX_CUT_PIECES} from './timber-cut-oss-28fbaed4fe66.js';
import {csvCell} from './supplier-costs-oss-e1fc0ab11001.js';
import {loadStoredMaterialList,appendMaterialRows,saveStoredMaterialList} from './material-list-oss-51e809669c03.js';
const $=id=>document.getElementById(id),key='hanitools-timber-cut:local';
try{if(localStorage.getItem('hanitools-open-language')==='en')$('lang').value='en'}catch{}
$('lang').addEventListener('change',()=>{try{localStorage.setItem('hanitools-open-language',$('lang').value)}catch{}});
let lang=$('lang').value==='en'?'en':'de',draft=example();
const tr=(de,en)=>lang==='de'?de:en;
let frameTransferred=false,roofTransferred=false,carportTransferred=false,consumedTransferKey=null;try{const carport=sessionStorage.getItem(CARPORT_CUT_TRANSFER_KEY),roof=sessionStorage.getItem(ROOF_CUT_TRANSFER_KEY),raw=sessionStorage.getItem(FRAME_CUT_TRANSFER_KEY);if(carport){consumedTransferKey=CARPORT_CUT_TRANSFER_KEY;draft=readCutProject(carport);carportTransferred=true}else if(roof){consumedTransferKey=ROOF_CUT_TRANSFER_KEY;draft=readCutProject(roof);roofTransferred=true}else if(raw){consumedTransferKey=FRAME_CUT_TRANSFER_KEY;draft=readCutProject(raw);frameTransferred=true}}catch{}
function example(){return {stockMm:'3000',kerfMm:'3',trimMm:'5',pieces:[{name:'A',lengthMm:'1900',quantity:2},{name:'B',lengthMm:'1000',quantity:2},{name:'C',lengthMm:'500',quantity:3}]}}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function input(label,value,onInput,numeric=false){
 const wrap=el('label',label),i=el('input');i.type='text';i.value=String(value);i.maxLength=numeric?12:100;if(numeric){i.inputMode='decimal';i.className='numeric'}i.addEventListener('input',()=>{onInput(i.value);renderResult()});wrap.append(i);return wrap;
}
function fields(){
 $('stock').replaceChildren(input(tr('Handelslänge (mm)','Stock length (mm)'),draft.stockMm,v=>draft.stockMm=v,true),input(tr('Sägefuge (mm)','Saw kerf (mm)'),draft.kerfMm,v=>draft.kerfMm=v,true),input(tr('Endbeschnitt je Ende (mm)','End trim per end (mm)'),draft.trimMm,v=>draft.trimMm=v,true));
 $('pieces').replaceChildren();draft.pieces.forEach((p,i)=>{
 const row=el('div',undefined,'piece');row.setAttribute('role','group');row.setAttribute('aria-label',tr('Stück ','Piece ')+(i+1));
 row.append(input(tr('Bezeichnung','Name'),p.name,v=>p.name=v),input(tr('Länge (mm)','Length (mm)'),p.lengthMm,v=>p.lengthMm=v,true),input(tr('Anzahl','Quantity'),p.quantity,v=>p.quantity=v,true));
 const del=el('button','×','danger no-print');del.type='button';del.disabled=draft.pieces.length===1;del.setAttribute('aria-label',tr('Stück entfernen ','Remove piece ')+(i+1));del.addEventListener('click',()=>{draft.pieces.splice(i,1);fields();renderResult()});row.append(del);$('pieces').append(row)
 });$('add').disabled=draft.pieces.length>=MAX_CUT_PIECES;
}
const format=(v,d=1)=>new Intl.NumberFormat(lang==='de'?'de-DE':'en-GB',{maximumFractionDigits:d}).format(v);
const mm=v=>format(v)+' mm';
const cutColor='#c9e1d8';
function renderResult(){
 try{
 const r=planTimberCuts(draft);$('error').textContent='';$('results').replaceChildren();
 const metrics=el('div',undefined,'metrics');for(const [label,value]of [[tr('Handelslängen','Stock lengths'),String(r.stockCount)],[tr('Ausnutzung','Utilization'),format(r.utilizationPercent)+' %'],[tr('Reststücke gesamt','Total offcuts'),mm(r.leftoverMm)],[tr('Sägeverlust + Beschnitt','Kerf + trim loss'),mm(r.kerfLossMm+r.trimLossMm)]]){
 const box=el('div',undefined,'metric');box.append(el('span',label),el('strong',value));metrics.append(box)}$('results').append(metrics);
 const legend=el('p',undefined,'legend');for(const [label,color]of [[tr('Zuschnitt','Cut'),'#c9e1d8'],[tr('Sägefuge/Beschnitt','Kerf/trim'),'#bf8e68'],[tr('Reststück','Offcut'),'#e1e9eb']]){const l=el('span'),sw=el('i');sw.style.backgroundColor=color;l.append(sw,document.createTextNode(label));legend.append(l)}$('results').append(legend);
 r.boards.forEach(b=>{
  const div=el('div',undefined,'board'),title=el('strong',tr('Handelslänge ','Stock ')+b.number+' · '+mm(r.stockMm));div.append(title);
  const bar=el('div',undefined,'stockbar');bar.setAttribute('role','img');bar.setAttribute('aria-label',b.pieces.map(p=>p.name+' '+p.lengthMm+' mm').join(', ')+', '+tr('Reststück ','Offcut ')+b.remainingMm+' mm');
  const segment=(length,color,label)=>{if(length<=0)return;const span=el('span',length/r.stockMm>.13?label:'');span.style.flexBasis=(length/r.stockMm*100)+'%';span.style.flexShrink='0';span.style.backgroundColor=color;span.title=label;bar.append(span)};
  segment(Number(String(draft.trimMm).replace(',','.')),'#bf8e68',tr('Beschnitt','Trim'));
  b.pieces.forEach((p,i)=>{segment(p.lengthMm,cutColor,p.name+' '+format(p.lengthMm));segment(p.kerfAfterMm,'#bf8e68',tr('Sägefuge','Kerf'))});
  segment(b.remainingMm,'#e1e9eb',tr('Rest ','Offcut ')+format(b.remainingMm));segment(Number(String(draft.trimMm).replace(',','.')),'#bf8e68',tr('Beschnitt','Trim'));div.append(bar);
  div.append(el('p',b.pieces.map(p=>p.name+' '+mm(p.lengthMm)).join('  ·  ')+'  |  '+tr('Reststück ','Offcut ')+mm(b.remainingMm),'sequence'));$('results').append(div);
 });return r;
 }catch(e){$('results').replaceChildren();$('error').textContent=tr('Bitte Eingaben prüfen. ','Please check inputs. ')+e.message;return null}
}
function render(){
 document.documentElement.lang=lang;const names={back:['← Alle Rechner','← All calculators'],title:['Holz-Zuschnittplan','Timber cutting plan'],subtitle:['Unterschiedliche Stücklängen aus Handelslängen planen, Sägefugen und Reststücke berücksichtigen.','Plan mixed cut lengths from stock, including saw kerf and offcuts.'],example:['Beispiel laden','Load example'],stockTitle:['Handelslänge und Sägefuge','Stock length and saw kerf'],trimNote:['Endbeschnitt je Ende enthält bereits den dafür nötigen Sägeverlust.','End trim per end includes the associated kerf.'],pieceTitle:['Benötigte Zuschnitte','Required cuts'],add:['+ Stück hinzufügen','+ Add piece'],resultsTitle:['Zuschnittvorschlag','Cutting proposal'],notice:['Heuristisches Verfahren mit absteigenden Stücklängen. Eine optimale globale Zuschnittkombination ist nicht garantiert. Keine Statik-, Befestigungs- oder Arbeitssicherheitsplanung. Tatsächliche Maße und Sägefuge vor dem Zuschnitt prüfen.','Heuristic method with decreasing cut lengths. A globally optimal combination is not guaranteed. No structural, fixing or occupational safety design. Verify actual sizes and kerf before cutting.'],projectTitle:['Projekt und Export','Project and export'],material:['Handelslängen in Materialliste übernehmen','Add stock lengths to material list'],materialLink:['Materialliste öffnen','Open material list'],save:['Lokal speichern','Save locally'],load:['Entwurf laden','Load draft'],removeDraft:['Entwurf entfernen','Remove draft'],exportJson:['Projektdatei sichern','Export project'],importJson:['Projektdatei laden','Import project'],exportCsv:['CSV herunterladen','Download CSV'],print:['Drucken / PDF','Print / PDF']};for(const [id,v]of Object.entries(names))$(id).textContent=tr(...v);document.title=$('title').textContent+' | HaniTools';fields();renderResult()
}
function msg(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error)}
function safe(f){try{f()}catch(e){msg(tr('Nicht möglich: ','Unable to complete: ')+e.message,true)}}
function dl(text,mime,name){const url=URL.createObjectURL(new Blob([text],{type:mime}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('lang').addEventListener('change',()=>{lang=$('lang').value;render()});$('example').addEventListener('click',()=>{draft=example();render()});$('add').addEventListener('click',()=>{if(draft.pieces.length<MAX_CUT_PIECES){draft.pieces.push({name:tr('Neues Stück','New piece'),lengthMm:'500',quantity:1});fields();renderResult();$('pieces').lastElementChild.querySelector('input').focus()}});
$('save').addEventListener('click',()=>safe(()=>{planTimberCuts(draft);localStorage.setItem(key,JSON.stringify(cutProject(draft)));msg(tr('Entwurf gespeichert.','Draft saved.'))}));
$('load').addEventListener('click',()=>safe(()=>{const raw=localStorage.getItem(key);if(!raw){msg(tr('Kein Entwurf gespeichert.','No saved draft.'));return}draft=readCutProject(raw);render();msg(tr('Entwurf geladen.','Draft loaded.'))}));
$('removeDraft').addEventListener('click',()=>safe(()=>{localStorage.removeItem(key);msg(tr('Entwurf entfernt.','Draft removed.'))}));
$('material').addEventListener('click',()=>safe(()=>{const r=planTimberCuts(draft);const list=appendMaterialRows(loadStoredMaterialList(localStorage),[{name:tr('Holz – Handelslängen','Timber stock lengths'),quantity:r.stockCount,unit:tr('Stk','pcs'),note:mm(r.stockMm),source:'timber-cut'}]);saveStoredMaterialList(localStorage,list);msg(tr('Handelslängen übernommen.','Stock lengths added.'))}));
$('exportJson').addEventListener('click',()=>safe(()=>{planTimberCuts(draft);dl(JSON.stringify(cutProject(draft),null,2),'application/json','holz-zuschnitt.json')}));
$('importJson').addEventListener('click',()=>$('file').click());$('file').addEventListener('change',async()=>{try{const f=$('file').files?.[0];if(!f)return;if(f.size>150000)throw new Error('File exceeds limit');draft=readCutProject(await f.text());render();msg(tr('Projekt geladen.','Project loaded.'))}catch(e){msg(tr('Ungültige Datei: ','Invalid file: ')+e.message,true)}finally{$('file').value=''}});
$('exportCsv').addEventListener('click',()=>safe(()=>{const r=planTimberCuts(draft),n=v=>String(v).replace('.',lang==='de'?',':'.');const rows=[[tr('Handelslänge','Stock'),tr('Stück','Piece'),tr('Länge (mm)','Length (mm)'),tr('Sägefuge (mm)','Kerf (mm)'),tr('Reststück (mm)','Offcut (mm)')]];for(const b of r.boards){for(const p of b.pieces)rows.push([b.number,p.name,n(p.lengthMm),n(p.kerfAfterMm),'']);rows.push([b.number,tr('Reststück','Offcut'),'','',n(b.remainingMm)])}dl('\ufeff'+rows.map(row=>row.map(csvCell).join(lang==='de'?';':',')).join('\r\n'),'text/csv;charset=utf-8','holz-zuschnitt.csv')}));
$('print').addEventListener('click',()=>safe(()=>{planTimberCuts(draft);window.print()}));render();if(consumedTransferKey)try{sessionStorage.removeItem(consumedTransferKey)}catch{}if(carportTransferred)msg(tr('Carport-Bauteilgruppe übernommen. Geometrievorschlag, keine fertigen Schnittmaße; Handelslängen prüfen.','Carport part group transferred. Geometric proposal, not finished cuts; check stock lengths.'));else if(roofTransferred)msg(tr('Sparren-Achsgeometrie übernommen. Kein fertiges Abbundmaß; Handelslänge und tatsächliche Zuschnittmaße prüfen.','Rafter axis geometry transferred. Not a final cut dimension; check stock and actual cut dimensions.'));else if(frameTransferred)msg(tr('Holzrahmen übernommen. Handelslänge und Sägeparameter vor dem Zuschnitt prüfen.','Timber frame transferred. Check stock length and saw settings before cutting.'));

document.documentElement.dataset.appReady='true';window.dispatchEvent(new Event('hani-app-ready'));
