import * as f from './index-v2.js';
const $=id=>document.getElementById(id);
const common=['reservePercent','Reserve (%)','Reserve (%)',5];
const configs={
 concrete:['Beton','Concrete',[['length','Länge (m)','Length (m)',5],['width','Breite (m)','Width (m)',4],['thickness','Dicke (m)','Thickness (m)',.15],common]],
 screed:['Estrich','Screed',[['area','Fläche (m²)','Area (m²)',20],['thicknessMm','Dicke (mm)','Thickness (mm)',50],['kgPerM2PerCm','Verbrauch (kg/m²/cm)','Consumption (kg/m²/cm)',20],['bagKg','Sackgewicht (kg)','Bag size (kg)',25],common]],
 masonry:['Mauerwerk','Masonry',[['wallArea','Wandfläche (m²)','Wall area (m²)',20],['openingArea','Öffnungen (m²)','Openings (m²)',3],['blocksPerM2','Steine/m²','Blocks/m²',12],common]],
 paving:['Pflaster','Paving',[['area','Fläche (m²)','Area (m²)',30],['stonesPerM2','Steine/m²','Stones/m²',10],['layerThicknessM','Schichtdicke (m), verdichtet','Compacted layer (m)',.15],common]],
 paint:['Farbe','Paint',[['area','Fläche (m²)','Area (m²)',100],['openingArea','Öffnungen (m²)','Openings (m²)',20],['coats','Anstriche','Coats',2],['coverageM2PerL','Ergiebigkeit (m²/l)','Coverage (m²/l)',8],['containerL','Gebinde (l)','Container (l)',10],common]],
 timber:['Holzbedarf','Timber',[['pieceLength','Stücklänge (m)','Piece length (m)',2],['pieceCount','Stückzahl','Piece count',7],['stockLength','Handelslänge (m)','Stock length (m)',5],common]],
 excavation:['Aushub','Excavation',[['length','Länge (m)','Length (m)',4],['width','Breite (m)','Width (m)',5],['depth','Tiefe (m)','Depth (m)',1.5],['bulkingPercent','Auflockerung (%)','Bulking (%)',20]]],
 materialCosts:['Materialkosten','Material costs',[['quantity','Menge','Quantity',10],['unitPrice','Einzelpreis (EUR)','Unit price (EUR)',2.5]]],
 plaster:['Putzbedarf','Plaster',[['area','Fläche (m²)','Area (m²)',40],['openingArea','Öffnungen (m²)','Openings (m²)',10],['thicknessMm','Schichtdicke (mm)','Layer thickness (mm)',10],['kgPerM2PerMm','Verbrauch (kg/m²/mm)','Consumption (kg/m²/mm)',1.2],['bagKg','Sackgewicht (kg)','Bag size (kg)',25],common]],
 insulationBoards:['Dämmplatten','Insulation boards',[['area','Fläche (m²)','Area (m²)',50],['openingArea','Öffnungen (m²)','Openings (m²)',5],['boardLengthM','Plattenlänge (m)','Board length (m)',1.2],['boardWidthM','Plattenbreite (m)','Board width (m)',.6],['boardsPerPack','Platten pro Paket','Boards per pack',6],['thicknessMm','Dämmstärke (mm)','Thickness (mm)',100],common]],
 thermalResistance:['U-Wert (Vorabschätzung)','U-value estimate',[['thicknessMm','Dämmstärke (mm)','Thickness (mm)',100],['lambdaWmK','Wärmeleitfähigkeit λ (W/mK)','Conductivity λ (W/mK)',.04],['otherResistance','Widerstand übriger Schichten (m²K/W)','Resistance of other layers (m²K/W)',0],['rsi','Innerer Übergangswiderstand (m²K/W)','Internal surface resistance (m²K/W)',.13],['rse','Äußerer Übergangswiderstand (m²K/W)','External surface resistance (m²K/W)',.04]]],
 bulkAggregate:['Schüttgut & Schotter','Bulk aggregate',[['area','Fläche (m²)','Area (m²)',20],['thicknessMm','Verdichtete Dicke (mm)','Compacted thickness (mm)',100],['looseFactor','Faktor lose / verdichtet','Loose / compacted factor',1.2],['bulkDensityKgM3','Lose Schüttdichte (kg/m³)','Loose bulk density (kg/m³)',1500],common]],
 membraneRolls:['Abdichtungsbahnen','Membrane rolls',[['area','Fläche (m²)','Area (m²)',30],['rollLengthM','Rollenlänge (m)','Roll length (m)',10],['rollWidthM','Rollenbreite (m)','Roll width (m)',1],['endLapM','Kopfüberdeckung (m)','End overlap (m)',.1],['sideLapM','Seitenüberdeckung (m)','Side overlap (m)',.1],common]],
 floorCovering:['Bodenbelag','Floor covering',[['area','Fläche (m²)','Area (m²)',25],['openingArea','Abzüge (m²)','Deductions (m²)',2],['packM2','Deckfläche pro Paket (m²)','Coverage per pack (m²)',2],common]]
};
const labels={
 netM3:['Nettovolumen (m³)','Net volume (m³)'],orderM3:['Bestellvolumen (m³)','Order volume (m³)'],netKg:['Nettomenge (kg)','Net quantity (kg)'],orderKg:['Bedarf inkl. Reserve (kg)','Quantity incl. reserve (kg)'],bags:['Säcke','Bags'],purchasedKg:['Einkaufsmenge (kg)','Purchased (kg)'],netM2:['Nettofläche (m²)','Net area (m²)'],netBlocks:['Nettobedarf (Stk.)','Net blocks'],orderBlocks:['Bestellmenge (Stk.)','Order blocks'],netStones:['Nettobedarf (Stk.)','Net stones'],orderStones:['Bestellmenge (Stk.)','Order stones'],compactedLayerM3:['Verdichtetes Schichtvolumen (m³)','Compacted volume (m³)'],netL:['Nettovolumen (l)','Net volume (l)'],orderL:['Bedarf inkl. Reserve (l)','Quantity incl. reserve (l)'],containers:['Gebinde','Containers'],purchasedL:['Einkaufsmenge (l)','Purchased (l)'],netM:['Nettolänge (m)','Net length (m)'],orderPieces:['Benötigte Stücke','Required pieces'],piecesPerStock:['Stücke je Handelslänge','Pieces per stock'],stockCount:['Handelslängen','Stock lengths'],purchasedM:['Einkaufslänge (m)','Purchased (m)'],inSituM3:['Festmaß (m³)','In-situ volume (m³)'],looseM3:['Lockervolumen (m³)','Loose volume (m³)'],total:['Gesamt (EUR)','Total (EUR)'],orderM2:['Bedarf inkl. Reserve (m²)','Coverage incl. reserve (m²)'],boards:['Platten','Boards'],packages:['Pakete','Packs'],purchasedM2:['Einkaufsfläche (m²)','Purchased area (m²)'],insulationResistance:['Dämmwiderstand (m²K/W)','Insulation resistance (m²K/W)'],totalResistance:['Gesamtwärmewiderstand (m²K/W)','Total resistance (m²K/W)'],uValue:['U-Wert (W/m²K)','U-value (W/m²K)'],orderTonnes:['Bestellgewicht (t)','Order weight (t)'],effectiveRollM2:['Rechnerische Deckfläche je Rolle (m²)','Estimated coverage per roll (m²)'],rolls:['Rollen','Rolls']
};
let lng=0;
const projectSchema='hanitools-open-estimate';
const storagePrefix='hanitools-open-estimate:';
const tr=(de,en)=>lng?en:de;
const buttonIds=['save','load','clear','exportJson','importJson','exportCsv','print'];
const buttonLabels=[['Lokal speichern','Save locally'],['Entwurf laden','Load draft'],['Entwurf entfernen','Remove draft'],['Projektdatei sichern','Export project'],['Projektdatei laden','Import project'],['CSV herunterladen','Download CSV'],['Drucken / PDF','Print / PDF']];
const getData=()=>Object.fromEntries([...new FormData($('form'))].map(([k,v])=>[k,v===''?NaN:Number(v)]));
function compute(key,data) {
 const config=configs[key];if(!Object.hasOwn(configs,key))throw new Error('Unknown calculator');
 if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Invalid inputs');
 const fields=config[2].map(x=>x[0]);
 if(Object.keys(data).length!==fields.length||fields.some(k=>!Object.hasOwn(data,k)||typeof data[k]!=='number'||!Number.isFinite(data[k])))throw new Error('Invalid inputs');
 return key==='materialCosts'?f.materialCosts({items:[{name:'Material',...data}]}):f[key](data);
}
function createProject(){const calculator=$('chooser').value, inputs=getData();compute(calculator,inputs);return {schema:projectSchema,version:1,calculator,inputs}}
function parseProject(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>100000)throw new Error('Invalid file size');const p=JSON.parse(raw);if(!p||p.schema!==projectSchema||p.version!==1||typeof p.calculator!=='string')throw new Error('Invalid project format');compute(p.calculator,p.inputs);return {calculator:p.calculator,inputs:p.inputs}}
function renderFields(values){
 const key=$('chooser').value; $('fields').replaceChildren();
 for(const [name,de,en,value] of configs[key][2]){
  const label=document.createElement('label');label.textContent=lng?en:de;
  const input=document.createElement('input');input.type='number';input.step='any';input.min='0';input.required=true;input.name=name;input.value=values&&Object.hasOwn(values,name)?values[name]:value;
  label.append(input);$('fields').append(label);
 }
 const cautions={
  timber:tr('Sägeverlust, Fehlstellen und Statik separat prüfen.','Check saw kerf, defects and structural requirements separately.'),
  excavation:tr('Keine Böschung, Verbau- oder Sicherheitsplanung.','No slope, shoring or excavation safety design.'),
  thermalResistance:tr('Vereinfachter eindimensionaler Überschlag für homogene Schichten. Kein GEG-, Feuchte- oder Wärmebrückennachweis. Übergangswiderstände passend zum Bauteil eingeben.','Simplified one-dimensional estimate for homogeneous layers. No compliance, moisture or thermal-bridge verification. Supply project-specific surface resistances.'),
  membraneRolls:tr('Rechnerische Deckfläche mit Überdeckungen. Zuschnitt, Aufkantungen, Überlappungen und Systemvorgaben am Objekt prüfen.','Estimated effective coverage. Check actual cuts, upstands, overlaps and system requirements.'),
  bulkAggregate:tr('Auflockerung und Schüttdichte anhand der Lieferantenangabe bestimmen. Feuchte und Verdichtung ändern das Ergebnis.','Confirm bulking factor and loose density with the supplier. Moisture and compaction affect the result.')
 };
 $('notice').textContent=tr('Mengenschätzung. Projektvorgaben und fachliche Anforderungen prüfen. ','Quantity estimate. Check project-specific factors and professional requirements. ')+(cautions[key]||'');
 $('message').textContent='';
 calculate();
}
function render(values){
 lng=$('lang').value==='en'?1:0; document.documentElement.lang=lng?'en':'de';
 const old=$('chooser').value;$('chooser').replaceChildren();
 for(const [key,v] of Object.entries(configs)){const option=document.createElement('option');option.value=key;option.textContent=v[lng];$('chooser').append(option)}
 if(old)$('chooser').value=old;
 $('chooserLabel').firstChild.textContent=tr('Rechner auswählen','Select calculator');
 $('tagline').textContent=tr('21 kostenlose Rechner für Bau und Handwerk – ohne Anmeldung','21 free construction calculators – no sign-up');
 $('calc').textContent=tr('Berechnen','Calculate');$('original').textContent=tr('Die sieben Originalrechner öffnen','Open the seven original calculators');
 $('status').textContent=tr('Diese Seite enthält 14 ergänzende Rechner. Alle Berechnungen und Dateien bleiben auf deinem Gerät.','This page contains 14 supplemental calculators. All calculations and files stay on your device.');
 $('projectTitle').textContent=tr('Projekt & Ergebnisse','Project & results');
 $('privacy').textContent=tr('Keine Registrierung. Entwürfe bleiben in diesem Browser. Projektdateien kannst du auf anderen Geräten laden.','No sign-up. Drafts stay in this browser. Import project files on other devices.');
 buttonIds.forEach((id,i)=>$(id).textContent=buttonLabels[i][lng]);
 renderFields(values);
}
function calculate(){
 try{
 const key=$('chooser').value,result=compute(key,getData());
 const format=new Intl.NumberFormat(lng?'en':'de',{maximumFractionDigits:4});
 $('result').textContent=Object.entries(result).filter(([k,v])=>labels[k]&&typeof v==='number').map(([k,v])=>labels[k][lng]+': '+format.format(v)).join('\n');
 return result;
 }catch(err){$('result').textContent=tr('Ungültige Eingabe: ','Invalid input: ')+err.message;return null}
}
function inform(message){$('message').textContent=message}
function safely(action){try{action()}catch(e){inform(tr('Nicht möglich: ','Unable to complete: ')+e.message)}}
function download(content,mime,name){const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function restore(raw){const p=parseProject(raw);$('chooser').value=p.calculator;renderFields(p.inputs);inform(tr('Projekt geladen.','Project loaded.'))}
$('form').addEventListener('submit',e=>{e.preventDefault();calculate()});
$('form').addEventListener('input',()=>calculate());
$('chooser').addEventListener('change',()=>renderFields());
$('lang').addEventListener('change',()=>render(getData()));
$('save').addEventListener('click',()=>safely(()=>{const p=createProject();localStorage.setItem(storagePrefix+p.calculator,JSON.stringify(p));inform(tr('Entwurf lokal gespeichert.','Draft saved locally.'))}));
$('load').addEventListener('click',()=>safely(()=>{const raw=localStorage.getItem(storagePrefix+$('chooser').value);if(!raw){inform(tr('Kein gespeicherter Entwurf vorhanden.','No saved draft found.'));return}restore(raw)}));
$('clear').addEventListener('click',()=>safely(()=>{localStorage.removeItem(storagePrefix+$('chooser').value);inform(tr('Lokaler Entwurf entfernt.','Local draft removed.'))}));
$('exportJson').addEventListener('click',()=>safely(()=>{const p=createProject();download(JSON.stringify(p,null,2),'application/json',p.calculator+'.json');inform(tr('Projektdatei erstellt.','Project file created.'))}));
$('importJson').addEventListener('click',()=>$('projectFile').click());
$('projectFile').addEventListener('change',async()=>{const file=$('projectFile').files?.[0];if(!file)return;try{if(file.size>100000)throw new Error('File too large');restore(await file.text())}catch(e){inform(tr('Projektdatei ungültig: ','Invalid project file: ')+e.message)}finally{$('projectFile').value=''}});
$('exportCsv').addEventListener('click',()=>safely(()=>{const project=createProject(),result=compute(project.calculator,project.inputs);const rows=[[tr('Position','Item'),tr('Wert','Value')],...Object.entries(result).filter(([k,v])=>labels[k]&&typeof v==='number').map(([k,v])=>[labels[k][lng],String(v)])];const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(lng?',':';')).join('\r\n');download('\ufeff'+csv,'text/csv;charset=utf-8',project.calculator+'.csv')}));
$('print').addEventListener('click',()=>safely(()=>{createProject();calculate();window.print()}));
render();
