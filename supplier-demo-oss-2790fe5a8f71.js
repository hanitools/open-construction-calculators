import {compareSuppliers,comparisonProject,readComparisonProject,csvCell,MAX_COMPARISON_ROWS} from './supplier-costs-oss-e1fc0ab11001.js';
import {COMPARISON_TRANSFER_KEY} from './material-list-oss-6966cfa50481.js';
const $=id=>document.getElementById(id);
try{if(localStorage.getItem('hanitools-open-language')==='en')$('language').value='en'}catch{}
$('language').addEventListener('change',()=>{try{localStorage.setItem('hanitools-open-language',$('language').value)}catch{}});
const storageKey='hanitools-supplier-comparison:local';
let lang=$('language').value==='en'?'en':'de', draft=example(),transferred=false;
if(new URLSearchParams(location.search).get('from')==='materialliste'){
 try{const raw=sessionStorage.getItem(COMPARISON_TRANSFER_KEY);if(raw){draft=readComparisonProject(raw);transferred=true;sessionStorage.removeItem(COMPARISON_TRANSFER_KEY)}}catch{}
 try{history.replaceState(history.state,'',location.pathname)}catch{}
}
const tr=(d,e)=>lang==='de'?d:e;
function example(){return {items:[{name:'Dämmplatte',unit:'m²',quantity:'45',priceA:'12,40',priceB:'12,80'},{name:'Klebemörtel',unit:'Sack',quantity:'10',priceA:'16,50',priceB:'15,80'}],vendorA:{name:'Anbieter A',discount:'5',shipping:'40'},vendorB:{name:'Anbieter B',discount:'3',shipping:'30'}}}
function blank(){return {name:'',unit:'Stk',quantity:'1',priceA:'',priceB:''}}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function field(label,value,handler,{decimal=false,maxLength=120}={}){
 const wrap=el('label',label);const input=el('input');input.type='text';input.value=value;input.maxLength=maxLength;input.autocomplete='off';
 if(decimal){input.inputMode='decimal';input.className='numeric';input.placeholder='0,00'}
 input.addEventListener('input',()=>{handler(input.value);renderResult()});wrap.append(input);return wrap;
}
function renderFields(){
 $('vendors').replaceChildren();
 for(const [key,letter]of [['vendorA','A'],['vendorB','B']]){
  const data=draft[key],block=el('div',undefined,'vendor');block.append(el('h3',tr('Anbieter ','Supplier ')+letter));
  block.append(field(tr('Name','Name'),data.name,v=>data.name=v,{maxLength:80}));
  const costs=el('div',undefined,'vendor-costs');
  costs.append(field(tr('Rabatt Warenwert (%)','Goods discount (%)'),data.discount,v=>data.discount=v,{decimal:true,maxLength:12}),field(tr('Fracht (€)','Shipping (€)'),data.shipping,v=>data.shipping=v,{decimal:true,maxLength:12}));
  block.append(costs);$('vendors').append(block);
 }
 $('items').replaceChildren();
 draft.items.forEach((row,i)=>{
  const line=el('div',undefined,'material-row');line.setAttribute('role','group');line.setAttribute('aria-label',tr('Position ','Item ')+(i+1));
  line.append(field(tr('Material','Material'),row.name,v=>row.name=v),field(tr('Einheit','Unit'),row.unit,v=>row.unit=v,{maxLength:24}),field(tr('Menge','Quantity'),row.quantity,v=>row.quantity=v,{decimal:true,maxLength:14}),field(tr('Preis A / Einheit (€)','Price A / unit (€)'),row.priceA,v=>row.priceA=v,{decimal:true,maxLength:14}),field(tr('Preis B / Einheit (€)','Price B / unit (€)'),row.priceB,v=>row.priceB=v,{decimal:true,maxLength:14}));
  const remove=el('button','×','danger no-print');remove.type='button';remove.setAttribute('aria-label',tr('Position entfernen ','Remove item ')+(i+1));remove.disabled=draft.items.length===1;remove.addEventListener('click',()=>{draft.items.splice(i,1);renderFields();renderResult()});line.append(remove);$('items').append(line);
 });
 $('add').disabled=draft.items.length>=MAX_COMPARISON_ROWS;
}
const euro=cents=>cents===null?'—':new Intl.NumberFormat(lang==='de'?'de-DE':'en-GB',{style:'currency',currency:'EUR'}).format(cents/100);
function renderResult(){
 try{
  const r=compareSuppliers(draft);
  $('error').textContent='';$('results').replaceChildren();
  const metrics=el('div',undefined,'summary');
  for(const [side,v] of [['A',r.a],['B',r.b]]){
   const box=el('div',undefined,'metric'+(r.cheaper===side?' win':''));
   box.append(el('span',v.name),el('strong',euro(v.totalCents)));
   if(v.missing)box.append(el('small',v.missing+' '+tr('Preis(e) fehlen','price(s) missing')));
   metrics.append(box);
  }
  const diff=el('div',undefined,'metric');
  diff.append(el('span',tr('Preisunterschied','Price difference')),el('strong',euro(r.differenceCents)),el('small',r.cheaper==='equal'?tr('Gleich teuer','Equal cost'):r.cheaper?tr('Günstiger: ','Lower cost: ')+(r.cheaper==='A'?r.a.name:r.b.name):tr('Beide Angebote vervollständigen','Complete both offers')));
  metrics.append(diff);$('results').append(metrics);
  const breakdown=el('div',undefined,'breakdown');
  for(const v of [r.a,r.b]){
   const block=el('div');block.append(el('h3',v.name));const dl=el('dl');
   for(const [label,amount]of [[tr('Warenwert','Goods subtotal'),v.subtotalCents],[tr('Rabatt','Discount'),-v.discountCents],[tr('Fracht','Shipping'),v.shippingCents],[tr('Gesamt','Total'),v.totalCents]]){
    dl.append(el('dt',label),el('dd',euro(amount),'numeric'));
   }block.append(dl);breakdown.append(block);
  }$('results').append(breakdown);
  return r;
 }catch(e){$('results').replaceChildren();$('error').textContent=tr('Bitte alle Pflichtangaben prüfen. ','Please check required values. ')+e.message;return null}
}
function render(){
 document.documentElement.lang=lang;
 const texts={back:['← Alle Rechner','← All calculators'],heading:['Lieferantenvergleich','Supplier comparison'],sub:['Materialpositionen, Rabatte und Frachtkosten vergleichen. Ohne Anmeldung.','Compare material items, discounts and shipping. No sign-up.'],example:['Beispiel laden','Load example'],supplierTitle:['Lieferanten','Suppliers'],basis:['Preise beider Angebote auf derselben Netto- oder Brutto-Basis eingeben. Rabatte gelten auf den Warenwert; Fracht wird danach addiert.','Use the same net or gross basis for both offers. Discounts apply to goods; shipping is added afterward.'],itemsTitle:['Materialpositionen','Material items'],add:['+ Position hinzufügen','+ Add item'],hint:['Leere Preise gelten als fehlendes Angebot. Preis 0 ist ein gültiger, kostenloser Artikel.','Empty prices count as missing. A price of 0 is a valid free item.'],resultTitle:['Ergebnis','Results'],projectTitle:['Projekt und Export','Project and export'],save:['Lokal speichern','Save locally'],load:['Entwurf laden','Load draft'],removeDraft:['Entwurf entfernen','Remove draft'],exportJson:['Projektdatei sichern','Export project'],importJson:['Projektdatei laden','Import project'],exportCsv:['CSV herunterladen','Download CSV'],print:['Drucken / PDF','Print / PDF'],privacy:['Alle Daten bleiben in deinem Browser. Es wird kein Konto benötigt.','All data stays in your browser. No account is required.'],disclaimer:['Unverbindlicher Preisvergleich. Lieferbedingungen, Mindestmengen, Steuern und Produktgleichwertigkeit vor der Bestellung prüfen.','Estimate only. Verify delivery conditions, minimum quantities, taxes and product equivalence before ordering.']};
 for(const [id,t]of Object.entries(texts))$(id).textContent=tr(...t);document.title=$('heading').textContent+' | HaniTools';
 renderFields();renderResult();
}
function message(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error)}
function safe(action){try{action()}catch(e){message(tr('Nicht möglich: ','Unable to complete: ')+e.message,true)}}
function dl(text,mime,name){const url=URL.createObjectURL(new Blob([text],{type:mime}));const link=el('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('language').addEventListener('change',()=>{lang=$('language').value;render()});
$('example').addEventListener('click',()=>{draft=example();render()});
$('add').addEventListener('click',()=>{if(draft.items.length<MAX_COMPARISON_ROWS){draft.items.push(blank());renderFields();renderResult();$('items').lastElementChild.querySelector('input').focus()}});
$('save').addEventListener('click',()=>safe(()=>{localStorage.setItem(storageKey,JSON.stringify(comparisonProject(draft)));message(tr('Entwurf gespeichert.','Draft saved.'))}));
$('load').addEventListener('click',()=>safe(()=>{const raw=localStorage.getItem(storageKey);if(!raw){message(tr('Kein gespeicherter Entwurf.','No saved draft.'));return}draft=readComparisonProject(raw);render();message(tr('Entwurf geladen.','Draft loaded.'))}));
$('removeDraft').addEventListener('click',()=>safe(()=>{localStorage.removeItem(storageKey);message(tr('Lokaler Entwurf entfernt.','Local draft removed.'))}));
$('exportJson').addEventListener('click',()=>safe(()=>dl(JSON.stringify(comparisonProject(draft),null,2),'application/json','lieferantenvergleich.json')));
$('importJson').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{try{const f=$('file').files?.[0];if(!f)return;if(f.size>100000)throw new Error('File exceeds 100 kB');draft=readComparisonProject(await f.text());render();message(tr('Projekt geladen.','Project loaded.'))}catch(e){message(tr('Ungültige Projektdatei: ','Invalid project file: ')+e.message,true)}finally{$('file').value=''}});
$('exportCsv').addEventListener('click',()=>safe(()=>{const r=compareSuppliers(draft),format=cents=>cents===null?'':(cents/100).toFixed(2).replace('.',lang==='de'?',':'.');const rows=[[tr('Material','Material'),tr('Einheit','Unit'),tr('Menge','Quantity'),r.a.name+' '+tr('Einzelpreis','Unit price'),r.b.name+' '+tr('Einzelpreis','Unit price'),r.a.name+' '+tr('Betrag','Amount'),r.b.name+' '+tr('Betrag','Amount')],...r.lines.map(x=>[x.name,x.unit,x.quantity,x.priceA,x.priceB,format(x.amountACents),format(x.amountBCents)]),[tr('Warenwert','Goods subtotal'),'','','','',format(r.a.subtotalCents),format(r.b.subtotalCents)],[tr('Rabatt','Discount'),'','','','',format(r.a.discountCents),format(r.b.discountCents)],[tr('Fracht','Shipping'),'','','','',format(r.a.shippingCents),format(r.b.shippingCents)],[tr('Gesamt','Total'),'','','','',format(r.a.totalCents),format(r.b.totalCents)]];dl('\ufeff'+rows.map(row=>row.map(csvCell).join(lang==='de'?';':',')).join('\r\n'),'text/csv;charset=utf-8','lieferantenvergleich.csv')}));
$('print').addEventListener('click',()=>safe(()=>{compareSuppliers(draft);window.print()}));
render();
if(transferred)message(tr('Materialpositionen übernommen. Preise ergänzen. Gespeicherter Entwurf bleibt unverändert.','Material items imported. Enter prices. Saved draft remains unchanged.'));

document.documentElement.dataset.appReady='true';window.dispatchEvent(new Event('hani-app-ready'));
