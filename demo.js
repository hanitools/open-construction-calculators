import * as f from './index.js';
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
 materialCosts:['Materialkosten','Material costs',[['quantity','Menge','Quantity',10],['unitPrice','Einzelpreis (EUR)','Unit price (EUR)',2.5]]]
};
const labels={
 netM3:['Nettovolumen (m³)','Net volume (m³)'],orderM3:['Bestellvolumen (m³)','Order volume (m³)'],netKg:['Nettomenge (kg)','Net quantity (kg)'],orderKg:['Bedarf inkl. Reserve (kg)','Quantity incl. reserve (kg)'],bags:['Säcke','Bags'],purchasedKg:['Einkaufsmenge (kg)','Purchased (kg)'],netM2:['Nettofläche (m²)','Net area (m²)'],netBlocks:['Nettobedarf (Stk.)','Net blocks'],orderBlocks:['Bestellmenge (Stk.)','Order blocks'],netStones:['Nettobedarf (Stk.)','Net stones'],orderStones:['Bestellmenge (Stk.)','Order stones'],compactedLayerM3:['Verdichtetes Schichtvolumen (m³)','Compacted volume (m³)'],netL:['Nettovolumen (l)','Net volume (l)'],orderL:['Bedarf inkl. Reserve (l)','Quantity incl. reserve (l)'],containers:['Gebinde','Containers'],purchasedL:['Einkaufsmenge (l)','Purchased (l)'],netM:['Nettolänge (m)','Net length (m)'],orderPieces:['Benötigte Stücke','Required pieces'],piecesPerStock:['Stücke je Handelslänge','Pieces per stock'],stockCount:['Handelslängen','Stock lengths'],purchasedM:['Einkaufslänge (m)','Purchased (m)'],inSituM3:['Festmaß (m³)','In-situ volume (m³)'],looseM3:['Lockervolumen (m³)','Loose volume (m³)'],total:['Gesamt (EUR)','Total (EUR)']
};
let lng=0;
function renderFields(){
 const key=$('chooser').value; $('fields').replaceChildren();
 for(const [name,de,en,value] of configs[key][2]){
  const label=document.createElement('label');label.textContent=lng?en:de;
  const input=document.createElement('input');input.type='number';input.step='any';input.min='0';input.required=true;input.name=name;input.value=value;
  label.append(input);$('fields').append(label);
 }
 $('notice').textContent=lng?'Estimation only. Check project-specific factors and professional requirements. Timber excludes saw kerf and defects. Excavation excludes excavation safety planning.':'Nur Mengenschätzung. Projektvorgaben und fachliche Anforderungen prüfen. Holz ohne Sägeverlust und Fehlstellen. Aushub ohne Sicherheitsplanung.';
 calculate();
}
function render(){
 lng=$('lang').value==='en'?1:0; document.documentElement.lang=lng?'en':'de';
 const old=$('chooser').value;$('chooser').replaceChildren();
 for(const [key,v] of Object.entries(configs)){const option=document.createElement('option');option.value=key;option.textContent=v[lng];$('chooser').append(option)}
 if(old)$('chooser').value=old;
 $('chooserLabel').firstChild.textContent=lng?'Select calculator':'Rechner auswählen';
 $('tagline').textContent=lng?'Free construction material calculators':'Freie Materialrechner für Bau und Handwerk';
 $('calc').textContent=lng?'Calculate':'Berechnen';$('original').textContent=lng?'Seven existing HaniTools calculators':'Die sieben bestehenden HaniTools-Rechner';
 $('status').textContent=lng?'Seven original calculators are available in the linked demo. This page contains eight supplemental estimators.':'Die sieben Originalrechner sind über den Link erreichbar. Diese Seite enthält acht ergänzende Rechner.';
 renderFields();
}
function calculate(){
 try{
 const key=$('chooser').value;const data=Object.fromEntries([...new FormData($('form'))].map(([k,v])=>[k,v===''?NaN:Number(v)]));
 const result=key==='materialCosts'?f.materialCosts({items:[{name:'Material',...data}]}):f[key](data);
 const format=new Intl.NumberFormat(lng?'en':'de',{maximumFractionDigits:3});
 $('result').textContent=Object.entries(result).filter(([k,v])=>labels[k]&&typeof v==='number').map(([k,v])=>labels[k][lng]+': '+format.format(v)).join('\n');
 }catch(err){$('result').textContent=(lng?'Invalid input: ':'Ungültige Eingabe: ')+err.message}
}
$('form').addEventListener('submit',e=>{e.preventDefault();calculate()});$('chooser').addEventListener('change',renderFields);$('lang').addEventListener('change',render);render();
