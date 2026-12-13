import {WALL_THERMAL_TRANSFER_KEY} from './studio-wall-oss-6fc3c9115c5b.js';
import {compareAssemblies,assemblyProject,readAssemblyProject,MAX_LAYERS} from './thermal-layers-oss-6f76d13ec1ed.js';
import {csvCell} from './supplier-costs-oss-e1fc0ab11001.js';
const $=id=>document.getElementById(id);
try{if(localStorage.getItem('hanitools-open-language')==='en')$('lang').value='en'}catch{}
$('lang').addEventListener('change',()=>{try{localStorage.setItem('hanitools-open-language',$('lang').value)}catch{}});
let lang=$('lang').value==='en'?'en':'de',draft=example(),wallTransferred=false;try{const raw=sessionStorage.getItem(WALL_THERMAL_TRANSFER_KEY);if(raw){draft=readAssemblyProject(raw);wallTransferred=true}}catch{}
const tr=(de,en)=>lang==='de'?de:en,storageKey='hanitools-thermal-layers:local';
const palette=['#98b4bc','#d6a773','#a2bea5','#d4c6a1','#93a7bb','#799b9d'];
function example(){const variant=(name,mm)=>({name,rsi:'0,13',rse:'0,04',layers:[{name:'Innenputz',thicknessMm:'15',lambda:'0,7'},{name:'Mauerwerk',thicknessMm:'240',lambda:'0,8'},{name:'Dämmung',thicknessMm:mm,lambda:'0,035'},{name:'Außenputz',thicknessMm:'10',lambda:'0,7'}]});return {a:variant('Variante A','100'),b:variant('Variante B','160')}}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function input(label,value,set,decimal=false){
 const wrap=el('label',label),field=el('input');field.type='text';field.value=value;field.maxLength=decimal?18:80;field.autocomplete='off';if(decimal){field.inputMode='decimal';field.className='numbers'}
 field.addEventListener('input',()=>{set(field.value);renderResult()});wrap.append(field);return wrap;
}
function renderFields(){
 $('variants').replaceChildren();
 for(const [key,letter] of [['a','A'],['b','B']]){
  const a=draft[key],box=el('section',undefined,'variant');box.setAttribute('aria-label',tr('Variante ','Variant ')+letter);
  box.append(el('h2',tr('Variante ','Variant ')+letter),input(tr('Bezeichnung','Name'),a.name,v=>a.name=v));
  const surfaces=el('div',undefined,'surface');
  surfaces.append(input(tr('Rsi (m²K/W)','Rsi (m²K/W)'),a.rsi,v=>a.rsi=v,true),input(tr('Rse (m²K/W)','Rse (m²K/W)'),a.rse,v=>a.rse=v,true));box.append(surfaces);
  a.layers.forEach((l,i)=>{
   const row=el('div',undefined,'layer');row.setAttribute('role','group');row.setAttribute('aria-label',letter+' '+tr('Schicht ','Layer ')+(i+1));
   row.append(input(tr('Schicht','Layer'),l.name,v=>l.name=v),input(tr('Dicke (mm)','Thickness (mm)'),l.thicknessMm,v=>l.thicknessMm=v,true),input('λ (W/mK)',l.lambda,v=>l.lambda=v,true));
   const rm=el('button','×','danger no-print');rm.type='button';rm.disabled=a.layers.length===1;rm.setAttribute('aria-label',tr('Schicht entfernen ','Remove layer ')+letter+' '+(i+1));rm.addEventListener('click',()=>{a.layers.splice(i,1);renderFields();renderResult()});row.append(rm);box.append(row);
  });
  const add=el('button',tr('+ Schicht hinzufügen','+ Add layer'),'no-print');add.type='button';add.style.marginTop='.8rem';add.disabled=a.layers.length>=MAX_LAYERS;add.addEventListener('click',()=>{a.layers.push({name:tr('Neue Schicht','New layer'),thicknessMm:'20',lambda:'0,04'});renderFields();renderResult()});box.append(add);$('variants').append(box);
 }
}
const format=(n,dec=3)=>new Intl.NumberFormat(lang==='de'?'de-DE':'en-GB',{maximumFractionDigits:dec}).format(n);
function renderResult(){
 try{
 const r=compareAssemblies(draft);$('error').textContent='';$('result').replaceChildren();
 const metrics=el('div',undefined,'metrics');
 for(const a of [r.a,r.b]){const metric=el('div',undefined,'metric');metric.append(el('span',a.name+' · U (W/m²K)'),el('strong',new Intl.NumberFormat(lang==='de'?'de-DE':'en-GB',{minimumFractionDigits:4,maximumFractionDigits:4}).format(a.uValue)),el('span','R = '+format(a.totalResistance)+' m²K/W'));metrics.append(metric)}
 const diff=el('div',undefined,'metric');diff.append(el('span',tr('U-Wert-Änderung B vs. A','U-value change B vs. A')),el('strong',format(r.relativeReductionPercent===0?0:-r.relativeReductionPercent,1)+' %'),el('span',tr('bezogen auf Variante A','relative to variant A')));metrics.append(diff);$('result').append(metrics);
 // Use one length scale for both variant bars. This illustrates thickness only.
 const max=Math.max(r.a.thicknessMm,r.b.thicknessMm);
 const bars=el('div',undefined,'bars');
 for(const a of [r.a,r.b]){
  const box=el('div');box.append(el('h3',a.name+' · '+format(a.thicknessMm,1)+' mm'));
  const bar=el('div',undefined,'layerbar');bar.setAttribute('role','img');bar.setAttribute('aria-label',a.layers.map(l=>l.name+' '+l.thicknessMm+' mm').join(', '));
  const legend=el('ul',undefined,'legend');
  a.layers.forEach((l,i)=>{const color=palette[i%palette.length],segment=el('span');segment.style.width=(l.thicknessMm/max*100)+'%';segment.style.backgroundColor=color;segment.title=l.name;bar.append(segment);const li=el('li'),swatch=el('span',undefined,'swatch');swatch.style.backgroundColor=color;li.append(swatch,el('span',l.name+' · '+format(l.thicknessMm,1)+' mm · R '+format(l.resistance,3)+' m²K/W'));legend.append(li)});
  box.append(bar,legend);bars.append(box);
 }$('result').append(bars);return r;
 }catch(e){$('result').replaceChildren();$('error').textContent=tr('Bitte Eingaben prüfen. ','Please check the inputs. ')+e.message;return null}
}
function render(){
 document.documentElement.lang=lang;
 const labels={back:['← Alle Rechner','← All calculators'],title:['U-Wert-Schichtenvergleich','Multilayer U-value comparison'],subtitle:['Zwei homogene Bauteilaufbauten vergleichen. Ohne Anmeldung.','Compare two homogeneous assemblies. No sign-up.'],example:['Beispiel laden','Load example'],copyA:['A nach B kopieren','Copy A to B'],resultTitle:['Ergebnis','Result'],formula:['R = Dicke (m) ÷ λ, U = 1 ÷ (Rsi + ΣR + Rse).','R = thickness (m) ÷ λ, U = 1 ÷ (Rsi + ΣR + Rse).'],notice:['Vereinfachte eindimensionale Rechnung. Kein GEG-, Feuchte-, Schimmel-, Wärmebrücken- oder Ausführungsnachweis. Wärmeleitwerte und Übergangswiderstände passend zum Projekt eingeben.','Simplified one-dimensional model. No compliance, moisture, mould, thermal-bridge or design verification. Enter project-specific conductivity and surface resistances.'],projectTitle:['Projekt und Export','Project and export'],save:['Lokal speichern','Save locally'],load:['Entwurf laden','Load draft'],removeDraft:['Entwurf entfernen','Remove draft'],exportJson:['Projektdatei sichern','Export project'],importJson:['Projektdatei laden','Import project'],exportCsv:['CSV herunterladen','Download CSV'],print:['Drucken / PDF','Print / PDF'],privacy:['Alle Werte bleiben auf deinem Gerät.','All values stay on your device.']};
 for(const [id,t]of Object.entries(labels))$(id).textContent=tr(...t);document.title=$('title').textContent+' | HaniTools';renderFields();renderResult();
}
function message(t,error=false){$('message').textContent=t;$('message').classList.toggle('error',error)}
function safe(f){try{f()}catch(e){message(tr('Nicht möglich: ','Unable to complete: ')+e.message,true)}}
function dl(text,mime,name){const url=URL.createObjectURL(new Blob([text],{type:mime}));const link=el('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('lang').addEventListener('change',()=>{lang=$('lang').value;render()});$('example').addEventListener('click',()=>{draft=example();render()});
$('copyA').addEventListener('click',()=>{draft.b={...structuredClone(draft.a),name:tr('Variante B','Variant B')};renderFields();renderResult()});
$('save').addEventListener('click',()=>safe(()=>{localStorage.setItem(storageKey,JSON.stringify(assemblyProject(draft)));message(tr('Entwurf gespeichert.','Draft saved.'))}));
$('load').addEventListener('click',()=>safe(()=>{const raw=localStorage.getItem(storageKey);if(!raw){message(tr('Kein Entwurf gespeichert.','No saved draft.'));return}draft=readAssemblyProject(raw);render();message(tr('Entwurf geladen.','Draft loaded.'))}));
$('removeDraft').addEventListener('click',()=>safe(()=>{localStorage.removeItem(storageKey);message(tr('Entwurf entfernt.','Draft removed.'))}));
$('exportJson').addEventListener('click',()=>safe(()=>dl(JSON.stringify(assemblyProject(draft),null,2),'application/json','uwert-schichten.json')));
$('importJson').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{try{const f=$('file').files?.[0];if(!f)return;if(f.size>100000)throw new Error('File exceeds 100 kB');draft=readAssemblyProject(await f.text());render();message(tr('Projekt geladen.','Project loaded.'))}catch(e){message(tr('Ungültige Datei: ','Invalid file: ')+e.message,true)}finally{$('file').value=''}});
$('exportCsv').addEventListener('click',()=>safe(()=>{const r=compareAssemblies(draft);const rows=[[tr('Variante','Variant'),tr('Schicht','Layer'),tr('Dicke mm','Thickness mm'),'λ W/mK','R m²K/W','U W/m²K']];const n=v=>String(v).replace('.',lang==='de'?',':'.');for(const a of [r.a,r.b]){for(const l of a.layers)rows.push([a.name,l.name,n(l.thicknessMm),n(l.lambda),n(l.resistance),'']);rows.push([a.name,tr('Gesamt','Total'),n(a.thicknessMm),'',n(a.totalResistance),n(a.uValue)])}dl('\ufeff'+rows.map(row=>row.map(csvCell).join(lang==='de'?';':',')).join('\r\n'),'text/csv;charset=utf-8','uwert-schichten.csv')}));
$('print').addEventListener('click',()=>safe(()=>{compareAssemblies(draft);window.print()}));render();if(wallTransferred){try{sessionStorage.removeItem(WALL_THERMAL_TRANSFER_KEY)}catch{}message(tr('Wärmewege übernommen. Die beiden Einzelwerte sind nicht der gewichtete Wand-U-Wert.','Heat paths transferred. The individual values are not the weighted wall U-value.'))}

document.documentElement.dataset.appReady='true';window.dispatchEvent(new Event('hani-app-ready'));
