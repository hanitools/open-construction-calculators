import {MATERIAL_LIST_KEY,COMPARISON_TRANSFER_KEY,MAX_MATERIAL_ROWS,emptyMaterialList,normalizeMaterialList,readMaterialList,loadStoredMaterialList,saveStoredMaterialList,toSupplierComparison,materialSourceLabel,materialCountLabel} from './material-list-oss-3cb08e5a74c1.js';
import {csvCell,comparisonProject} from './supplier-costs-oss-e1fc0ab11001.js';
const $=id=>document.getElementById(id);
try{if(localStorage.getItem('hanitools-open-language')==='en')$('lang').value='en'}catch{}
$('lang').addEventListener('change',()=>{try{localStorage.setItem('hanitools-open-language',$('lang').value)}catch{}});let lang=$('lang').value==='en'?'en':'de',draft;
try{draft=loadStoredMaterialList(localStorage)}catch{draft=emptyMaterialList();$('message').textContent='Gespeicherte Liste konnte nicht gelesen werden.'}
const tr=(de,en)=>lang==='de'?de:en;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function field(label,value,onInput,{numeric=false,maxLength=120}={}){
 const wrap=el('label',label),input=el('input');input.type=numeric?'number':'text';if(numeric){input.step='any';input.min='0';input.max='1000000';input.className='numeric'}else input.maxLength=maxLength;
 input.value=String(value??'');input.addEventListener('input',()=>onInput(numeric?(input.value===''?NaN:Number(input.value)):input.value));wrap.append(input);return wrap;
}
function renderRows(){
 $('rows').replaceChildren();$('count').textContent=materialCountLabel(draft.rows.length,lang);
 if(!draft.rows.length)$('rows').append(el('p',tr('Noch keine Materialpositionen. Übernimm Bestellmengen aus den Rechnern oder füge hier eigene Positionen hinzu.','No items yet. Add order quantities from calculators or enter your own items here.'),'empty'));
 draft.rows.forEach((r,i)=>{
 const row=el('div',undefined,'row');row.setAttribute('role','group');row.setAttribute('aria-label',tr('Position ','Item ')+(i+1));
 row.append(field(tr('Material','Material'),r.name,v=>r.name=v),field(tr('Menge','Quantity'),r.quantity,v=>r.quantity=v,{numeric:true}),field(tr('Einheit','Unit'),r.unit,v=>r.unit=v,{maxLength:24}),field(tr('Hinweis','Note'),r.note,v=>r.note=v,{maxLength:240}));
 const del=el('button','×','danger no-print');del.type='button';del.setAttribute('aria-label',tr('Position entfernen ','Remove item ')+(i+1));del.addEventListener('click',()=>{draft.rows.splice(i,1);renderRows()});row.append(del);
 if(r.source)row.append(el('small',tr('Herkunft: ','Source: ')+materialSourceLabel(r.source,lang)));
 $('rows').append(row);
 });$('add').disabled=draft.rows.length>=MAX_MATERIAL_ROWS;
}
function render(){
 document.documentElement.lang=lang;
 const labels={back:['← Alle Rechner','← All calculators'],title:['Gemeinsame Materialliste','Shared material list'],subtitle:['Bedarf aus mehreren Berechnungen zusammenführen. Ohne Konto.','Collect requirements from several calculations. No account.'],itemsTitle:['Materialpositionen','Material items'],add:['+ Position hinzufügen','+ Add item'],actionsTitle:['Projekt und Export','Project and export'],rounding:['Für den Lieferantenvergleich werden Mengen auf drei Nachkommastellen gerundet. Ursprüngliche Werte bleiben in dieser Liste erhalten.','Quantities are rounded to three decimals for supplier comparison. Original values remain in this list.'],compare:['Zum Lieferantenvergleich','Open supplier comparison'],save:['Lokal speichern','Save locally'],load:['Gespeicherte Liste laden','Load saved list'],exportJson:['Projektdatei sichern','Export project'],importJson:['Projektdatei laden','Import project'],exportCsv:['CSV herunterladen','Download CSV'],print:['Drucken / PDF','Print / PDF'],privacy:['Die Liste bleibt im Browser. Für Gerätewechsel Projektdatei herunterladen.','The list stays in the browser. Download the project file for use on another device.'],note:['Übernommene Mengen sind Schätzwerte. Verpackungseinheiten, Produkte und tatsächliche Bestellmengen prüfen. Positionen werden nicht automatisch zusammengefasst.','Transferred quantities are estimates. Verify packages, products and actual order quantities. Items are not merged automatically.']};
 for(const [id,v]of Object.entries(labels))$(id).textContent=tr(...v);document.title=$('title').textContent+' | HaniTools';
 $('listLabel').firstChild.textContent=tr('Projektbezeichnung','Project name');$('listName').value=draft.name;renderRows();
}
function msg(t,error=false){$('message').textContent=t;$('message').classList.toggle('error',error)}
function safe(action){try{action()}catch(e){msg(tr('Nicht möglich: ','Unable to complete: ')+e.message,true)}}
function download(text,mime,name){const url=URL.createObjectURL(new Blob([text],{type:mime}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('lang').addEventListener('change',()=>{lang=$('lang').value;render()});$('listName').addEventListener('input',()=>draft.name=$('listName').value);
$('add').addEventListener('click',()=>{if(draft.rows.length<MAX_MATERIAL_ROWS){draft.rows.push({name:tr('Neue Position','New item'),quantity:1,unit:tr('Stk','pcs'),note:'',source:''});renderRows();$('rows').lastElementChild.querySelector('input').focus()}});
$('save').addEventListener('click',()=>safe(()=>{saveStoredMaterialList(localStorage,draft);msg(tr('Materialliste gespeichert.','Material list saved.'))}));
$('load').addEventListener('click',()=>safe(()=>{if(localStorage.getItem(MATERIAL_LIST_KEY)===null){msg(tr('Keine Liste gespeichert.','No saved list.'));return}draft=loadStoredMaterialList(localStorage);render();msg(tr('Materialliste geladen.','Material list loaded.'))}));
$('exportJson').addEventListener('click',()=>safe(()=>download(JSON.stringify(normalizeMaterialList(draft),null,2),'application/json','materialliste.json')));
$('importJson').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{try{const f=$('file').files?.[0];if(!f)return;if(f.size>150000)throw new Error('File too large');draft=readMaterialList(await f.text());render();msg(tr('Projektdatei geladen.','Project loaded.'))}catch(e){msg(tr('Projektdatei ungültig: ','Invalid project: ')+e.message,true)}finally{$('file').value=''}});
$('exportCsv').addEventListener('click',()=>safe(()=>{const list=normalizeMaterialList(draft);const rows=[[tr('Material','Material'),tr('Menge','Quantity'),tr('Einheit','Unit'),tr('Hinweis','Note'),tr('Herkunft','Source')],...list.rows.map(r=>[r.name,lang==='de'?String(r.quantity).replace('.',','):String(r.quantity),r.unit,r.note,materialSourceLabel(r.source,lang)])];download('\ufeff'+rows.map(r=>r.map(csvCell).join(lang==='de'?';':',')).join('\r\n'),'text/csv;charset=utf-8','materialliste.csv')}));
$('print').addEventListener('click',()=>safe(()=>{normalizeMaterialList(draft);window.print()}));
$('compare').addEventListener('click',()=>safe(()=>{const p=comparisonProject(toSupplierComparison(draft));sessionStorage.setItem(COMPARISON_TRANSFER_KEY,JSON.stringify(p));window.location.assign('./kostenvergleich.html?from=materialliste')}));
render();

document.documentElement.dataset.appReady='true';window.dispatchEvent(new Event('hani-app-ready'));
