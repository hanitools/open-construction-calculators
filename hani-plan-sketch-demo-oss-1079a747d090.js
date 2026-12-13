import {normalizePlan,readPlan,PLAN_STORAGE_KEY,MAX_ROOMS} from './hani-plan-model-oss-626df222a63c.js';
import {sketchGeometry,sketchDrawing,sketchExample,addSketchRoom,moveSketchRoom,SKETCH_STORAGE_KEY,SKETCH_TRANSFER_KEY} from './hani-plan-sketch-oss-864cf5d6c819.js';
const $=id=>document.getElementById(id),tr=(d,e)=>lang==='en'?e:d;
let lang='de';try{lang=localStorage.getItem('hanitools-open-language')==='en'?'en':'de'}catch{}
let draft=sketchExample(),selected=draft.raeume[0].id,mode='2d',drawing,drag=null;
const fmt=n=>new Intl.NumberFormat(lang==='en'?'en-GB':'de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const words={back:['← Alle Rechner','← All calculators'],heading:['Hani Plan – Grundriss-Skizze','Hani Plan – Floor plan sketch'],subtitle:['Rechteckige Räume erfassen, verschieben und in 2D oder isometrisch ansehen.','Create and move rectangular rooms, view in 2D or isometric projection.'],projectLabel:['Projektname','Project name'],viewTitle:['Grundriss','Floor plan'],viewIso:['Isometrisch','Isometric'],roomLabel:['Raum auswählen','Select room'],add:['+ Raum','+ Room'],example:['Beispiel','Example'],remove:['Raum entfernen','Remove room'],moveHint:['Raum antippen und ziehen (10-cm-Raster) oder X/Y eingeben.','Tap and drag a room (10 cm snap) or enter X/Y.'],resultTitle:['Flächen und Raumkanten','Areas and room edges'],limits:['Schematische Vorabschätzung: rechteckige Räume, keine Wandstärken, Türen, Fenster oder geprüften DIN-Wandmaße. Gemeinsame Kanten werden geometrisch einmal gezählt. Außenflächen sind in der geometrischen Raumfläche enthalten.','Schematic estimate: rectangular rooms, no wall thickness, doors, windows or verified DIN wall measurements. Shared edges are counted once. Outdoor areas are included in geometric room area.'],tableRoom:['Raum','Room'],tableDims:['Maße (m)','Dimensions (m)'],tableArea:['Fläche (m²)','Area (m²)'],tableEdge:['Umfang (m)','Perimeter (m)'],exportTitle:['Projekt und Export','Project and export'],save:['Lokal speichern','Save locally'],load:['Entwurf laden','Load draft'],loadAreas:['Flächenentwurf laden','Load area draft'],export:['JSON exportieren','Export JSON'],import:['JSON importieren','Import JSON'],svg:['SVG exportieren','Export SVG'],print:['Drucken / PDF','Print / PDF'],areas:['In Flächenrechner übernehmen','Transfer to area calculator'],privacy:['Alle Daten bleiben auf diesem Gerät. Die Übernahme öffnet den Flächenrechner, ohne dessen gespeicherten Entwurf zu überschreiben.','Data stays on this device. Transferring opens the area calculator without overwriting its saved draft.']};
const fields={name:['Raumname','Room name'],breite:['Breite (m)','Width (m)'],tiefe:['Tiefe (m)','Depth (m)'],hoehe:['Lichte Höhe (m)','Clear height (m)'],x:['X (m)','X (m)'],y:['Y (m)','Y (m)']};
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
function msg(s,bad=false){$('message').textContent=s;$('message').className=bad?'error':''}
function safe(fn){try{fn()}catch{msg(tr('Aktion fehlgeschlagen. Eingaben oder Browserspeicher prüfen.','Action failed. Check inputs or browser storage.'),true)}}
function commit(p,id=selected){draft=normalizePlan(p);selected=draft.raeume.some(r=>r.id===id)?id:draft.raeume[0].id;render()}
function render(){
 document.documentElement.lang=lang;document.title=tr(...words.heading);for(const [id,w]of Object.entries(words))$(id).textContent=tr(...w);
 $('project').value=draft.projekt;$('lang').value=lang;$('room').replaceChildren();
 for(const r of draft.raeume){const o=el('option',r.name);o.value=r.id;$('room').append(o)}$('room').value=selected;
 const r=draft.raeume.find(r=>r.id===selected);$('fields').replaceChildren();$('editError').textContent='';
 for(const [key,w]of Object.entries(fields)){const l=el('label',tr(...w)),input=el('input');input.id='field-'+key;input.value=r[key];if(key==='name')input.maxLength=100;else input.inputMode='decimal';l.append(input);$('fields').append(l);input.addEventListener('change',()=>{try{let v=input.value;commit({...draft,raeume:draft.raeume.map(q=>q.id===selected?{...q,[key]:v}:q)})}catch{input.setAttribute('aria-invalid','true');$('editError').textContent=tr('Ungültige Eingabe. Vorheriger gültiger Wert bleibt im Modell.','Invalid input. Previous valid value is retained.')}})}
 $('view2d').setAttribute('aria-pressed',String(mode==='2d'));$('viewIso').setAttribute('aria-pressed',String(mode==='iso'));
 drawing=sketchDrawing(draft,{mode,selected,lang});$('drawing').innerHTML=drawing.svg;if(mode==='iso')$('drawing').firstElementChild.classList.add('iso');
 $('printDrawing').innerHTML=sketchDrawing(draft,{lang}).svg+sketchDrawing(draft,{mode:'iso',lang}).svg;
 const g=sketchGeometry(draft),invalid=g.overlaps.length>0;
 $('overlap').textContent=invalid?tr('Räume überlappen. Summe kann doppelt zählen; eindeutige Kanten und Flächenübernahme erst nach Korrektur.','Rooms overlap. Area sum may double-count; unique edges and transfer require correction.'):'';
 $('metrics').replaceChildren();for(const [d,e,v,u]of [['Summe Raumflächen','Sum of room areas',g.areas.totalArea,'m²'],['Raumumfänge (Summe)','Room perimeters (sum)',g.roomPerimeter,'m'],['Eindeutige Raumkanten','Unique room edges',g.uniqueEdgeLength,'m'],['Gemeinsame Kanten','Shared edges',g.sharedEdgeLength,'m'],['Äußere Raumkanten','Outer room edges',g.outerEdgeLength,'m']]){const n=el('div');n.className='metric';n.append(el('small',tr(d,e)),el('strong',v===null?'—':fmt(v)+' '+u));$('metrics').append(n)}
 $('rows').replaceChildren();for(const r of draft.raeume){const row=el('tr');for(const v of [r.name,fmt(r.breite)+' × '+fmt(r.tiefe),fmt(r.breite*r.tiefe),fmt(2*(r.breite+r.tiefe))])row.append(el('td',v));$('rows').append(row)}
 $('areas').disabled=invalid;$('remove').disabled=draft.raeume.length===1;$('add').disabled=draft.raeume.length>=MAX_ROOMS;
}
$('room').addEventListener('change',()=>{selected=$('room').value;render()});
$('project').addEventListener('change',()=>{try{commit({...draft,projekt:$('project').value})}catch{$('project').value=draft.projekt;msg(tr('Projektname ungültig.','Invalid project name.'),true)}});
$('lang').addEventListener('change',()=>{lang=$('lang').value;try{localStorage.setItem('hanitools-open-language',lang)}catch{}render()});
$('view2d').addEventListener('click',()=>{mode='2d';render()});$('viewIso').addEventListener('click',()=>{mode='iso';render()});
$('example').addEventListener('click',()=>commit(sketchExample()));
$('add').addEventListener('click',()=>safe(()=>{let i=1;while(draft.raeume.some(r=>r.id==='sketch-'+i))i++;const id='sketch-'+i;commit(addSketchRoom(draft,id,tr('Raum ','Room ')+i),id)}));
$('remove').addEventListener('click',()=>{if(draft.raeume.length>1)commit({...draft,raeume:draft.raeume.filter(r=>r.id!==selected)})});
function svgPoint(e,svg){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
const canvas=$('drawing');
canvas.addEventListener('pointerdown',e=>{const group=e.target.closest('g[data-room]');if(!group||e.button!==0)return;const id=group.dataset.room;if(mode==='iso'){selected=id;render();return}const svg=canvas.firstElementChild,r=draft.raeume.find(r=>r.id===id);if(!r)return;e.preventDefault();const start=svgPoint(e,svg);drag={id,r,start,group,svg,pointer:e.pointerId,dx:0,dy:0};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;const p=svgPoint(e,drag.svg);drag.dx=p.x-drag.start.x;drag.dy=p.y-drag.start.y;drag.group.setAttribute('transform','translate('+drag.dx+' '+drag.dy+')')});
canvas.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.pointer)return;const d=drag;drag=null;try{const distance=Math.hypot(d.dx,d.dy);if(distance<2){selected=d.id;render()}else commit(moveSketchRoom(draft,d.id,d.r.x+d.dx/drawing.scale,d.r.y+d.dy/drawing.scale),d.id)}catch{render();msg(tr('Position außerhalb des zulässigen Bereichs.','Position outside allowed range.'),true)}});
canvas.addEventListener('pointercancel',()=>{if(drag){drag=null;render()}});
function dl(data,type,name){const url=URL.createObjectURL(new Blob([data],{type}));const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$('save').addEventListener('click',()=>safe(()=>{localStorage.setItem(SKETCH_STORAGE_KEY,JSON.stringify(normalizePlan(draft)));msg(tr('Entwurf lokal gespeichert.','Draft saved locally.'))}));
function load(key){safe(()=>{const raw=localStorage.getItem(key);if(!raw){msg(tr('Kein gespeicherter Entwurf.','No saved draft.'));return}commit(readPlan(raw));msg(tr('Entwurf geladen.','Draft loaded.'))})}
$('load').addEventListener('click',()=>load(SKETCH_STORAGE_KEY));$('loadAreas').addEventListener('click',()=>load(PLAN_STORAGE_KEY));
$('export').addEventListener('click',()=>safe(()=>dl(JSON.stringify(normalizePlan(draft),null,2),'application/json','hani-plan-grundriss.json')));
$('svg').addEventListener('click',()=>safe(()=>dl(sketchDrawing(draft,{mode,lang}).svg,'image/svg+xml','hani-plan-grundriss-'+mode+'.svg')));
$('import').addEventListener('click',()=>$('file').click());$('file').addEventListener('change',async()=>{try{const f=$('file').files?.[0];if(!f)return;if(f.size>150000)throw Error();commit(readPlan(await f.text()));msg(tr('Projekt geladen.','Project loaded.'))}catch{msg(tr('Ungültige Datei.','Invalid file.'),true)}finally{$('file').value=''}});
$('print').addEventListener('click',()=>window.print());
$('areas').addEventListener('click',()=>safe(()=>{if(sketchGeometry(draft).overlaps.length)throw Error();sessionStorage.setItem(SKETCH_TRANSFER_KEY,JSON.stringify(normalizePlan(draft)));location.assign('./hani-plan-flaechen.html')}));
render();document.documentElement.dataset.appReady='true';window.dispatchEvent(new Event('hani-app-ready'));
