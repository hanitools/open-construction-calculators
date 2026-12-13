import * as f from './index-oss-ef9e80589d2c.js';
import {estimateSketch,renderEstimateSketch} from './estimate-visuals-oss-f4f063360efb.js';
import {estimateMaterialRows,loadStoredMaterialList,appendMaterialRows,saveStoredMaterialList} from './material-list-oss-6966cfa50481.js';
const $=id=>document.getElementById(id);
try{if(localStorage.getItem('hanitools-open-language')==='en')$('lang').value='en'}catch{}
$('lang').addEventListener('change',()=>{try{localStorage.setItem('hanitools-open-language',$('lang').value)}catch{}});
const numberFormat=(lang,max=4)=>new Intl.NumberFormat(lang==='de'?'de-DE':'en-GB',{maximumFractionDigits:max});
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
 floorCovering:['Bodenbelag','Floor covering',[['area','Fläche (m²)','Area (m²)',25],['openingArea','Abzüge (m²)','Deductions (m²)',2],['packM2','Deckfläche pro Paket (m²)','Coverage per pack (m²)',2],common]],
 jointSealant:['Fugendichtstoff','Joint sealant',[['lengthM','Fugenlänge (m)','Joint length (m)',12],['widthMm','Fugenbreite (mm)','Joint width (mm)',8],['depthMm','Fugentiefe (mm)','Joint depth (mm)',5],['cartridgeMl','Kartusche (ml)','Cartridge (ml)',310],common]],
 wallpaper:['Tapetenbedarf','Wallpaper',[['wallLengthM','Wandlänge gesamt (m)','Total wall length (m)',5],['wallHeightM','Wandhöhe (m)','Wall height (m)',2.5],['rollLengthM','Rollenlänge (m)','Roll length (m)',10.05],['rollWidthM','Rollenbreite (m)','Roll width (m)',.53],['trimMm','Zuschnittzugabe (mm)','Trimming allowance (mm)',50],['repeatMm','Rapport (mm, 0 = ohne)','Pattern repeat (mm, 0 = none)',0],common]],
 decking:['Terrassendielen','Decking boards',[['deckLengthM','Länge in Dielenrichtung (m)','Board run length (m)',3],['deckWidthM','Breite quer zu Dielen (m)','Width across boards (m)',1],['boardLengthM','Handelslänge (m)','Stock board length (m)',3.6],['boardWidthMm','Deckbreite Dielen (mm)','Board face width (mm)',145],['gapMm','Fugenbreite (mm)','Gap (mm)',5],common]],
 skirting:['Sockelleisten','Skirting boards',[['wallLengthM','Wandlänge gesamt (m)','Total wall length (m)',18],['openingLengthM','Türöffnungen und Abzüge (m)','Door openings and deductions (m)',2],['stockLengthM','Handelslänge (m)','Stock length (m)',2.5],common]],
 gutter:['Dachrinnenbedarf','Gutter quantities',[['runLengthM','Gerade Rinnenlänge (m)','Straight gutter length (m)',12],['stockLengthM','Handelslänge (m)','Stock length (m)',3],['maxBracketSpacingM','Max. Halterabstand laut System (m)','Max. bracket spacing per system (m)',.5],common]],
 fence:['Zaunelemente','Fence panels',[['lengthM','Zaunlänge (m)','Fence length (m)',10],['maxPanelWidthM','Maximale Feldbreite (m)','Maximum panel width (m)',2],['gateWidthM','Torbreite am Ende (m)','End gate width (m)',1],common]]
};
const labels={
 orderM:['Bedarf inkl. Reserve (m)','Length incl. reserve (m)'],connectors:['Rinnenverbinder (ohne Reserve)','Connectors (excl. reserve)'],brackets:['Rinnenhalter (ohne Reserve)','Brackets (excl. reserve)'],
 netM3:['Nettovolumen (m³)','Net volume (m³)'],orderM3:['Bestellvolumen (m³)','Order volume (m³)'],netKg:['Nettomenge (kg)','Net quantity (kg)'],orderKg:['Bedarf inkl. Reserve (kg)','Quantity incl. reserve (kg)'],bags:['Säcke','Bags'],purchasedKg:['Einkaufsmenge (kg)','Purchased (kg)'],netM2:['Nettofläche (m²)','Net area (m²)'],netBlocks:['Nettobedarf (Stk.)','Net blocks'],orderBlocks:['Bestellmenge (Stk.)','Order blocks'],netStones:['Nettobedarf (Stk.)','Net stones'],orderStones:['Bestellmenge (Stk.)','Order stones'],compactedLayerM3:['Verdichtetes Schichtvolumen (m³)','Compacted volume (m³)'],netL:['Nettovolumen (l)','Net volume (l)'],orderL:['Bedarf inkl. Reserve (l)','Quantity incl. reserve (l)'],containers:['Gebinde','Containers'],purchasedL:['Einkaufsmenge (l)','Purchased (l)'],netM:['Nettolänge (m)','Net length (m)'],orderPieces:['Benötigte Stücke','Required pieces'],piecesPerStock:['Stücke je Handelslänge','Pieces per stock'],stockCount:['Handelslängen','Stock lengths'],purchasedM:['Einkaufslänge (m)','Purchased (m)'],inSituM3:['Festmaß (m³)','In-situ volume (m³)'],looseM3:['Lockervolumen (m³)','Loose volume (m³)'],total:['Gesamt (EUR)','Total (EUR)'],orderM2:['Bedarf inkl. Reserve (m²)','Coverage incl. reserve (m²)'],boards:['Platten','Boards'],packages:['Pakete','Packs'],purchasedM2:['Einkaufsfläche (m²)','Purchased area (m²)'],insulationResistance:['Dämmwiderstand (m²K/W)','Insulation resistance (m²K/W)'],totalResistance:['Gesamtwärmewiderstand (m²K/W)','Total resistance (m²K/W)'],uValue:['U-Wert (W/m²K)','U-value (W/m²K)'],orderTonnes:['Bestellgewicht (t)','Order weight (t)'],effectiveRollM2:['Rechnerische Deckfläche je Rolle (m²)','Estimated coverage per roll (m²)'],rolls:['Rollen','Rolls'],netMl:['Nettomenge (ml)','Net quantity (ml)'],orderMl:['Bedarf inkl. Reserve (ml)','Quantity incl. reserve (ml)'],cartridges:['Kartuschen','Cartridges'],purchasedMl:['Einkaufsmenge (ml)','Purchased (ml)'],cutLength:['Bahnlänge (m)','Cut length (m)'],strips:['Bahnen','Drops'],orderStrips:['Bahnen inkl. Reserve','Drops incl. reserve'],stripsPerRoll:['Bahnen pro Rolle','Drops per roll'],orderBoards:['Dielen inkl. Reserve','Boards incl. reserve'],panels:['Zaunfelder','Panels'],orderPanels:['Zaunfelder inkl. Reserve','Panels incl. reserve'],posts:['Pfosten (ohne Reserve)','Posts (excl. reserve)'],panelWidthM:['Rechnerische Feldbreite (m)','Estimated panel width (m)']
};
// All entries link only to calculator code in this open project.
const groups={planning:['Architektur & Planung','Architecture & planning'],roof:['Dach & Fassade','Roof & facade'],interior:['Innenausbau','Interior'],ground:['Außenanlage & Rohbau','Site & structure'],material:['Material & Kosten','Materials & cost']};
const meta={
 concrete:['ground','Betonvolumen und Zuschlag','Concrete volume and reserve','Länge × Breite × Dicke','Length × width × thickness'],
 screed:['interior','Estrichmenge und Säcke','Screed quantity and bags','Fläche × Dicke (cm) × Verbrauch, plus Reserve','Area × thickness (cm) × consumption, plus reserve'],
 masonry:['ground','Steine mit Öffnungsabzug','Blocks excluding openings','Nettofläche × Steine/m², auf ganze Steine gerundet','Net area × blocks/m², rounded up'],
 paving:['ground','Pflastersteine und Schichtvolumen','Pavers and layer volume','Fläche × Steine/m²; Fläche × Schichtdicke','Area × stones/m²; area × layer depth'],
 paint:['interior','Anstriche und Gebinde','Coats and containers','Nettofläche × Anstriche ÷ Ergiebigkeit','Net area × coats ÷ coverage'],
 timber:['material','Handelslängen für gleiche Zuschnitte','Stock lengths for equal cuts','Stücke je Handelslänge = abgerundete Handelslänge ÷ Stücklänge','Pieces per stock = floor(stock length ÷ piece length)'],
 excavation:['ground','Festmaß und gelöstes Volumen','In-situ and loose volume','Länge × Breite × Tiefe × Auflockerungsfaktor','Length × width × depth × bulking factor'],
 materialCosts:['material','Einzelpreis und Menge','Unit price and quantity','Menge × Einzelpreis, je Position auf Cent gerundet','Quantity × unit price, rounded to cents per line'],
 plaster:['interior','Schichtdicke und Sackbedarf','Layer thickness and bags','Nettofläche × Schichtdicke (mm) × Verbrauch','Net area × thickness (mm) × consumption'],
 insulationBoards:['roof','Dämmplatten und Pakete','Insulation boards and packs','Nettofläche inkl. Reserve ÷ Deckfläche je Platte','Net area incl. reserve ÷ coverage per board'],
 thermalResistance:['roof','Vereinfachter Wärmeverlust','Simplified heat transfer','U = 1 ÷ (Rsi + d/λ + Rübrige + Rse)','U = 1 ÷ (Rsi + d/λ + Rother + Rse)'],
 bulkAggregate:['ground','Verdichtetes und loses Schüttgut','Compacted and loose aggregate','Fläche × Dicke × Auflockerungsfaktor × Schüttdichte','Area × depth × bulking factor × bulk density'],
 membraneRolls:['roof','Rollenzahl mit Überdeckung','Roll count with laps','Deckfläche je Rolle = (Länge − Kopfüberdeckung) × (Breite − Seitenüberdeckung)','Effective roll area = (length − end lap) × (width − side lap)'],
 floorCovering:['interior','Pakete und Verschnitt','Packs and waste','Nettofläche inkl. Reserve ÷ Deckfläche pro Paket','Net area incl. reserve ÷ pack coverage'],
 jointSealant:['interior','Kartuschen für rechteckige Fugen','Cartridges for rectangular joints','Fugenlänge (m) × Breite (mm) × Tiefe (mm) = ml','Joint length (m) × width (mm) × depth (mm) = ml'],
 wallpaper:['interior','Bahnen, Rapport und Rollen','Strips, repeat and rolls','Bahnen = Wandlänge ÷ Rollenbreite; Zuschnittlänge auf Rapport aufrunden','Drops = wall length ÷ roll width; cut length rounded to repeat'],
 decking:['ground','Dielen mit Fugenabstand','Boards including internal gaps','Dielen = (Breite + Fuge) ÷ (Dielenbreite + Fuge), aufrunden','Boards = (width + gap) ÷ (board width + gap), round up'],
 skirting:['interior','Leistenlänge mit Türabzug','Board length less door openings','(Wandlänge − Abzüge) × Reservefaktor ÷ Handelslänge, aufrunden','(Wall length − deductions) × reserve factor ÷ stock length, round up'],
 gutter:['roof','Rinnen, Verbinder und Halter','Gutter lengths, connectors and brackets','Rinnenstücke = Bedarf inkl. Reserve ÷ Handelslänge, aufrunden; Halter = Rinnenlänge ÷ max. Abstand, aufrunden + 1','Stock pieces = reserved length ÷ stock length, round up; brackets = run length ÷ max. spacing, round up + 1'],
 fence:['ground','Gerader Zaun mit Endtor','Straight fence with end gate','Felder = (Gesamtlänge − Torbreite) ÷ max. Feldbreite, aufrunden','Panels = (length − gate width) ÷ max panel width, round up']
};
const originals=[
 ['gefaelleplan-rechner','roof','Flachdach-Gefälleplan','Flat-roof slope','Höhen, Abläufe, 3D und DXF','Heights, drains, 3D and DXF'],
 ['steildach-rechner','roof','Steildach','Pitched roof','Ziegel, Lattung, First und Zubehör','Tiles, battens, ridge and accessories'],
 ['fenster-rechner','roof','Fenster & Türen','Windows & doors','Aufmaß, Rahmen und Montage','Measurements, frames and installation'],
 ['wdvs-rechner','roof','WDVS & Fassade','External insulation','Dämmung, Putz und Zubehör','Insulation, render and accessories'],
 ['trockenbau-rechner','interior','Trockenbau','Drywall','Platten, Profile und Wandaufbau','Boards, profiles and walls'],
 ['fliesen-rechner','interior','Fliesenbedarf','Tile quantities','Verschnitt, Kleber und Fugen','Waste, adhesive and joints'],
 ['fliesen-schnittplan','interior','Fliesen-Schnittplan','Tile cut plan','Verlegung und Zuschnitt','Layout and cutting']
];
let lng=0,currentSketch=null,currentMaterialRows=[];
function renderDirectory(){
 const group=$('group').value,term=$('search').value.trim().toLocaleLowerCase(),list=$('directory');list.replaceChildren();
 const entries=[{href:'./hani-plan-holzverbindungen.html',g:'planning',name:tr('Hani Plan Studio – Holzverbindungen','Hani Plan Studio – Wood joints'),desc:tr('Überblattung, Zapfen, Schwalbenschwanzprofil','Half-lap, tenon, dovetail profile'),keywords:'Hani Plan Studio Holzverbindung Zapfen Schlitz Überblattung Schwalbenschwanz Holzbau joinery wood joint tenon mortise dovetail lap'},{href:'./hani-plan-plattenzuschnitt.html',g:'interior',name:tr('Hani Plan Studio – Plattenzuschnitt','Hani Plan Studio – Sheet cutting'),desc:tr('Plattenbelegung, Sägefugen und Reststücke','Sheet layouts, kerf and offcuts'),keywords:'Hani Plan Studio Plattenzuschnitt Schnittplan Verschnitt Optimierung Holzplatte Tischler Schreiner sheet cutting layout optimization woodworking'},{href:'./hani-plan-schrank.html',g:'interior',name:tr('Hani Plan Studio – Schrankplaner','Hani Plan Studio – Cabinet planner'),desc:tr('Korpus, Fächer, Türen und Plattenstückliste','Carcass, bays, doors and panel list'),keywords:'Hani Plan Studio Möbel Schrank Tischler Schreiner Platten Zuschnitt cabinet furniture wardrobe panels woodworking'},{href:'./hani-plan-wandaufbau.html',g:'planning',name:tr('Hani Plan Studio – Wandaufbau','Hani Plan Studio – Wall assembly'),desc:tr('Schichten, Holzanteil, Dämmung und U-Wert-Näherung','Layers, timber share, insulation and U-value estimate'),keywords:'Hani Plan Studio Wandaufbau Dämmung U-Wert Holzrahmen Gefach Schichten wall assembly insulation timber thermal'},{href:'./hani-plan-carport.html',g:'planning',name:tr('Hani Plan Studio – Carportplaner','Hani Plan Studio – Carport planner'),desc:tr('Pfosten, Dach, Holzliste und räumliche Skizze','Posts, roof, timber list and spatial sketch'),keywords:'Hani Plan Studio Carport Überdachung Pfosten Holzbau Dach Terrassenüberdachung carport canopy timber roof posts'},{href:'./hani-plan-dachstudio.html',g:'roof',name:tr('Hani Plan Studio – Dachplaner','Hani Plan Studio – Roof planner'),desc:tr('Sattel- und Pultdach, Sparren, Latten und Fläche','Gable and mono-pitch, rafters, battens and area'),keywords:'Hani Plan Studio Dach Dachplaner Sparren Dachlatten Satteldach Pultdach Holz roof rafter batten gable mono pitch'},{href:'./hani-plan-holzrahmen.html',g:'planning',name:tr('Hani Plan Studio – Holzrahmenbau','Hani Plan Studio – Timber framing'),desc:tr('Ständerwerk, Öffnungen, Holzliste und Zuschnitt','Studs, openings, timber list and cuts'),keywords:'Hani Plan Studio Holzrahmen Holzbau Wand Ständer Fenster Tür timber framing wood stud wall openings'},{href:'./hani-plan-grundriss.html',g:'planning',name:tr('Hani Plan – Grundriss-Skizze','Hani Plan – Floor plan sketch'),desc:tr('Räume verschieben, Flächen, 2D und Isometrie','Move rooms, areas, 2D and isometric view'),keywords:'Hani Plan Grundriss Skizze Raum Räume Architektur Flächen floor plan sketch rooms isometric'},{href:'./hani-plan-hoai.html',g:'planning',name:tr('Hani Plan – HOAI-Honorarorientierung','Hani Plan – HOAI fee orientation'),desc:tr('Honorarzonen, Leistungsphasen und Bandbreite','Fee zones, service phases and reference range'),keywords:'Hani Plan HOAI Architekt Honorar Leistungsphasen Honorarzone Architektenhonorar fee architecture building'},{href:'./hani-plan-kosten.html',g:'planning',name:tr('Hani Plan – Baukostenrahmen','Hani Plan – Construction budget range'),desc:tr('BGF, Kennwerte und Kostengruppen','Gross floor area, rates and cost groups'),keywords:'Hani Plan Baukosten Kostenrahmen DIN 276 BGF Kostengruppen Bauplanung construction budget cost building gross floor area'},{href:'./hani-plan-treppe.html',g:'planning',name:tr('Hani Plan – Treppenrechner','Hani Plan – Stair calculator'),desc:tr('Steigungen, Auftritte und bemaßter Schnitt','Risers, treads and dimensioned section'),keywords:'Treppe Treppenrechner DIN 18065 Steigung Auftritt Lauflänge Schnitt Hani Plan stair stairs risers treads section'},{href:'./hani-plan-grz.html',g:'planning',name:tr('Hani Plan – GRZ/GFZ','Hani Plan – Site coverage & floor area ratio'),desc:tr('Grundstücksausnutzung und Lageplan','Plot coverage and site plan'),keywords:'GRZ GFZ Grundflächenzahl Geschossflächenzahl Bebauungsplan Grundstück Hani Plan zoning floor area ratio site coverage'},{href:'./hani-plan-flaechen.html',g:'planning',name:tr('Hani Plan – Wohnfläche & Flächenbilanz','Hani Plan – Living area & area schedule'),desc:tr('WoFlV, Dachschrägen, Balkone und DIN-277-Flächengruppen','Living area, sloping ceilings, balconies and DIN 277 area groups'),keywords:'Hani Plan Architektur Planung Wohnen Wohnfläche Wohnflächenberechnung DIN 277 WoFlV Grundfläche BGF NRF living area architecture planning floor area'},...originals.map(([route,g,de,en,descDe,descEn])=>({route,g,name:tr(de,en),desc:tr(descDe,descEn+' · German interface'),keywords:[de,en,descDe,descEn].join(' ')})),{href:'./holz-zuschnitt.html',g:'material',name:tr('Holz-Zuschnittplan','Timber cutting plan'),desc:tr('Gemischte Stücklängen, Sägefuge und Reststücke','Mixed cut lengths, kerf and offcuts'),keywords:'Holz Zuschnitt Sägefuge Reststück Handelslängen timber stock cutting saw kerf'}, {href:'./schichten-uwert.html',g:'roof',name:tr('U-Wert-Schichtenvergleich','Multilayer U-value comparison'),desc:tr('Zwei Bauteilaufbauten mit einzelnen Schichten','Two assemblies with individual layers'),keywords:'U-Wert Schichtenvergleich Dämmstärke Wärme Widerstand thermal insulation multilayer assembly'}, {href:'./kostenvergleich.html',g:'material',name:tr('Lieferantenvergleich','Supplier comparison'),desc:tr('Mehrere Preise, Rabatte und Fracht','Multiple prices, discounts and shipping'),keywords:'Lieferantenvergleich Materialkosten Preisvergleich Angebot Rabatt Fracht supplier comparison price shipping discount'},...Object.entries(configs).map(([key,c])=>({key,g:meta[key][0],name:c[lng],desc:meta[key][lng+1],keywords:[c[0],c[1],meta[key][1],meta[key][2]].join(' ')}))];
 const matches=entries.filter(e=>(!group||e.g===group)&&(!term||e.keywords.toLocaleLowerCase().includes(term)));
 for(const e of matches){
  const el=document.createElement(e.route||e.href?'a':'button');
  el.className='directory-card';if(e.route||e.href){el.href=e.href||('./original.html?rechner='+encodeURIComponent('/'+e.route))}else{el.type='button';el.addEventListener('click',()=>{$('chooser').value=e.key;renderFields();$('workspace').scrollIntoView({block:'start'});$('chooser').focus({preventScroll:true})})}
  const strong=document.createElement('strong'),desc=document.createElement('span');
  strong.textContent=e.name;desc.textContent=e.desc;el.append(strong,desc);list.append(el);
 }
 $('matches').textContent=matches.length+' '+tr('Rechner','calculators');
}
function setupDirectory(){
 const selected=$('group').value;$('group').replaceChildren();
 for(const [key,names] of [['',[tr('Alle Gewerke','All trades'),tr('Alle Gewerke','All trades')]],...Object.entries(groups)]){
  const option=document.createElement('option');option.value=key;option.textContent=names[lng];$('group').append(option);
 }
 $('group').value=selected;
 $('directoryTitle').textContent=tr('Rechnerübersicht','Calculator directory');
 $('searchLabel').textContent=tr('Rechner suchen','Find a calculator');
 $('search').placeholder=tr('z. B. Dach, Fliesen, Beton','e.g. roof, tiles, concrete');
 $('groupLabel').textContent=tr('Gewerk','Trade');
 renderDirectory();
}
const projectSchema='hanitools-open-estimate';
const storagePrefix='hanitools-open-estimate:';
const tr=(de,en)=>lng?en:de;
const buttonIds=['save','load','clear','exportJson','importJson','exportCsv','print'];
const buttonLabels=[['Lokal speichern','Save locally'],['Entwurf laden','Load draft'],['Entwurf entfernen','Remove draft'],['Projektdatei sichern','Export project'],['Projektdatei laden','Import project'],['CSV herunterladen','Download CSV'],['Drucken / PDF','Print / PDF']];
const getData=()=>Object.fromEntries([...new FormData($('form'))].map(([k,v])=>[k,v===''?NaN:Number(v)]));
function compute(key,data) {
 if(!Object.hasOwn(configs,key))throw new Error('Unknown calculator');const config=configs[key];
 if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Invalid inputs');
 const fields=config[2].map(x=>x[0]);
 if(Object.keys(data).length!==fields.length)throw new Error('Invalid inputs');
 for(const field of fields)if(!Object.hasOwn(data,field)||typeof data[field]!=='number'||!Number.isFinite(data[field]))throw new Error(field+' must be a finite number');
 const result=key==='materialCosts'?f.materialCosts({items:[{name:'Material',...data}]}):f[key](data);
 if(Object.values(result).some(v=>typeof v==='number'&&!Number.isFinite(v)))throw new RangeError('Quantity overflow');
 return result;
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
 $('formatHelp').replaceChildren();
 if(key==='masonry'||key==='paving'){
  const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent=tr('Steine/m² aus Format berechnen','Calculate units/m² from dimensions');details.append(summary);
  const grid=document.createElement('div');grid.className='fields';const inputs=[];
  for(const [de,en,val] of [['Steinlänge (mm)','Unit length (mm)',key==='paving'?200:240],['Sichtbare Steinbreite / Höhe (mm)','Visible unit width / height (mm)',key==='paving'?100:113],['Fuge längs (mm)','Horizontal joint (mm)',key==='paving'?3:10],['Fuge quer (mm)','Vertical joint (mm)',key==='paving'?3:12]]){
   const label=document.createElement('label'),input=document.createElement('input');label.textContent=tr(de,en);input.type='number';input.min='0';input.step='any';input.value=val;label.append(input);grid.append(label);inputs.push(input);
  }
  const apply=document.createElement('button'),hint=document.createElement('small');apply.type='button';apply.textContent=tr('Format übernehmen','Apply dimensions');hint.textContent=tr('Beispielmaße, keine Herstellerformate. Sichtmaß einschließlich passender Fugen berücksichtigen; Verband und Randzuschnitte separat prüfen.','Example dimensions, not manufacturer specifications. Use exposed unit dimensions and matching joints; check bond and edge cuts separately.');
  apply.addEventListener('click',()=>{try{const dimensions=inputs.map(i=>i.value===''?NaN:Number(i.value));const quantity=f.unitsPerSquareMetre({lengthMm:dimensions[0],widthMm:dimensions[1],jointLengthMm:dimensions[2],jointWidthMm:dimensions[3]});$('fields').querySelector('[name="'+(key==='paving'?'stonesPerM2':'blocksPerM2')+'"]').value=quantity;calculate();}catch(e){hint.textContent=tr('Bitte gültige Steinmaße und Fugen eingeben.','Enter valid unit dimensions and joints.')}});
  details.append(grid,apply,hint);$('formatHelp').append(details);
 }
 if(key==='thermalResistance'){const a=document.createElement('a');a.href='./schichten-uwert.html';a.textContent=tr('Schichtaufbau statt R-Wert eingeben','Enter individual layers instead of R-value');$('formatHelp').append(a)}
 const cautions={
  timber:tr('Sägeverlust, Fehlstellen und Statik separat prüfen.','Check saw kerf, defects and structural requirements separately.'),
  excavation:tr('Keine Böschung, Verbau- oder Sicherheitsplanung.','No slope, shoring or excavation safety design.'),
  thermalResistance:tr('Vereinfachter eindimensionaler Überschlag für homogene Schichten. Kein GEG-, Feuchte- oder Wärmebrückennachweis. Übergangswiderstände passend zum Bauteil eingeben.','Simplified one-dimensional estimate for homogeneous layers. No compliance, moisture or thermal-bridge verification. Supply project-specific surface resistances.'),
  membraneRolls:tr('Rechnerische Deckfläche mit Überdeckungen. Zuschnitt, Aufkantungen, Überlappungen und Systemvorgaben am Objekt prüfen.','Estimated effective coverage. Check actual cuts, upstands, overlaps and system requirements.'),
  bulkAggregate:tr('Auflockerung und Schüttdichte anhand der Lieferantenangabe bestimmen. Feuchte und Verdichtung ändern das Ergebnis.','Confirm bulking factor and loose density with the supplier. Moisture and compaction affect the result.'),
  jointSealant:tr('Rechteckiger Fugenquerschnitt. Hinterfüllung, Fugengeometrie und Produktvorgaben separat prüfen.','Rectangular cross-section. Check backing material, actual joint geometry and product specifications.'),
  wallpaper:tr('Gleichmäßige Wandhöhe, gerader Rapport. Versetzte Muster und Öffnungen separat planen.','Uniform wall height and straight repeat. Plan offset patterns and openings separately.'),
  decking:tr('Ein Rechteck, durchgehende Dielen ohne Stoß. Unterkonstruktion, Dehnung und Befestigung sind separat zu planen.','Single rectangle with continuous boards. Substructure, expansion and fixing require separate planning.'),
  skirting:tr('Summierte Längen, keine individuelle Zuschnittoptimierung. Ecken, Stöße und tatsächlichen Verschnitt separat prüfen.','Aggregate lengths, not an individual cut optimization. Check corners, joints and actual offcuts separately.'),
  gutter:tr('Eine gerade Rinne mit Haltern rechnerisch an beiden Enden. Abstand und Zusatzhalter nach Herstellerangabe; Ecken, Ablauf, Gefälle, Überdeckung und hydraulische Dimensionierung separat prüfen.','One straight run with nominal brackets at both ends. Follow system requirements for spacing and additional brackets; check corners, outlets, fall, laps and hydraulic sizing separately.'),
  fence:tr('Gerader Zaun, optional ein Tor am Ende. Ecken, Hang, Pfostenfundamente und Windlast separat prüfen.','Straight fence, optional end gate. Check corners, slopes, foundations and wind loads separately.')
 };
 $('notice').textContent=tr('Mengenschätzung. Projektvorgaben und fachliche Anforderungen prüfen. ','Quantity estimate. Check project-specific factors and professional requirements. ')+(cautions[key]||'');
 $('formula').textContent=meta[key][lng+3];
 $('formulaTitle').textContent=tr('Rechenweg','Calculation');
 $('message').textContent='';
 calculate();
}
function render(values){
 lng=$('lang').value==='en'?1:0; document.documentElement.lang=lng?'en':'de';
 const old=$('chooser').value;$('chooser').replaceChildren();
 for(const [key,v] of Object.entries(configs)){const option=document.createElement('option');option.value=key;option.textContent=v[lng];$('chooser').append(option)}
 if(old)$('chooser').value=old;else{const initial=new URLSearchParams(location.search).get('calculator');if(initial&&Object.hasOwn(configs,initial))$('chooser').value=initial;}
 $('chooserLabel').firstChild.textContent=tr('Rechner auswählen','Select calculator');
 document.title=tr('HaniTools – Kostenlose Bedarfsrechner','HaniTools – Free construction calculators');
 $('originLabel').textContent=tr('Ein Open-Source-Projekt von','An open-source project by');$('sourceLink').textContent=tr('Quellcode auf GitHub','Source on GitHub');$('licenseLink').textContent=tr('MIT-Lizenz','MIT license');
 $('workflowLink').textContent=tr('Carport-Angebotsentwurf','Carport estimate workflow');
 $('studioLink').textContent=tr('Hani Plan Studio – Projektmappe öffnen','Open Hani Plan Studio project binder');
 $('tagline').textContent=tr('43 kostenlose Rechner für Bau und Handwerk – ohne Anmeldung','43 free construction calculators – no sign-up');
 $('calc').textContent=tr('Berechnen','Calculate');$('original').textContent=tr('Zu den sieben Originalrechnern in der Übersicht','Find the seven original calculators in the directory');
 $('status').textContent=tr('20 Einzelrechner, 16 ergänzende Spezialrechner und 7 Originalrechner (Deutsch). Alle Berechnungen und Dateien bleiben auf deinem Gerät.','20 single-form calculators, 16 specialized supplemental tools and 7 original calculators (German). All calculations and files stay on your device.');
 $('projectTitle').textContent=tr('Projekt & Ergebnisse','Project & results');$('materialLink').textContent=tr('Materialliste öffnen','Open material list');$('transferMaterial').textContent=tr('Bestellmengen in Materialliste übernehmen','Add order quantities to material list');
 $('diagramTitle').textContent=tr('Maßstäbliche Skizze','Dimensioned sketch');$('diagramNote').textContent=tr('Schematische Geometrie aus den Eingaben. Ansichten jeweils separat skaliert.','Schematic geometry derived from the inputs. Each view is scaled independently.');$('downloadSvg').textContent=tr('Skizze als SVG sichern','Download sketch as SVG');
 $('privacy').textContent=tr('Keine Registrierung. Entwürfe bleiben in diesem Browser. Projektdateien kannst du auf anderen Geräten laden.','No sign-up. Drafts stay in this browser. Import project files on other devices.');
 buttonIds.forEach((id,i)=>$(id).textContent=buttonLabels[i][lng]);
 setupDirectory();
 renderFields(values);
}
function friendlyError(err,key){
 const msg=String(err.message||err);
 if(lng)return msg;
 const field=configs[key]?.[2].find(([name])=>msg.startsWith(name+' '));
 if(field)return field[1]+': '+(msg.includes('positive integer')?'Bitte eine positive ganze Zahl eingeben.':msg.includes('integer')?'Bitte eine ganze Zahl eingeben.':msg.includes('non-negative')?'Bitte eine Zahl größer oder gleich null eingeben.':msg.includes('positive')?'Bitte eine Zahl größer als null eingeben.':'Bitte eine gültige Zahl eingeben.');
 const translations={
 'Invalid inputs':'Bitte alle Eingabefelder vollständig ausfüllen.','Unknown calculator':'Unbekannter Rechner.','Openings exceed area':'Die Öffnungen dürfen die Gesamtfläche nicht überschreiten.','Quantity overflow':'Die berechnete Menge ist zu groß. Bitte Maße und Einheiten prüfen.','Package count exceeds safe range':'Die Anzahl der Gebinde ist zu groß. Bitte Eingaben prüfen.','Required piece exceeds available stock length':'Die Stücklänge ist größer als die Handelslänge.','Invalid pieces per stock':'Ungültige Stückzahl pro Handelslänge.','Amount exceeds safe range':'Der Betrag ist zu groß.','Total exceeds safe range':'Die Gesamtsumme ist zu groß.','Invalid thermal resistance':'Der Wärmewiderstand ist ungültig.','Loose volume factor must be at least 1':'Der Auflockerungsfaktor muss mindestens 1 betragen.','Mass overflow':'Die berechnete Masse ist zu groß.','Overlap must be smaller than roll dimensions':'Die Überdeckung muss kleiner als die Rollenmaße sein.','Cut length exceeds roll length':'Die Zuschnittlänge ist größer als die Rollenlänge.','Invalid strips per roll':'Die Anzahl der Bahnen pro Rolle ist ungültig.','Board is shorter than deck run; select longer stock':'Die Dielen sind zu kurz. Bitte eine größere Handelslänge wählen.','Gate width must be smaller than fence length':'Die Torbreite muss kleiner als die Zaunlänge sein.','Deductions exceed wall length':'Die Abzüge dürfen die Wandlänge nicht überschreiten.','Invalid file size':'Die Datei ist zu groß oder ungültig.','Invalid project format':'Ungültiges Projektformat.'
 };
 return translations[msg]||'Bitte die Eingaben und Einheiten prüfen.';
}
function calculate(){
 try{
 const key=$('chooser').value,data=getData(),result=compute(key,data);
 const format=numberFormat(langCode());
 $('calculationHint').textContent='';
 if(key==='wallpaper'){const base=f.wallpaper({...data,trimMm:0,reservePercent:0});$('calculationHint').textContent=tr('Vergleich ohne Zuschneidezugabe und Reserve: ','Comparison without trim allowance and reserve: ')+format.format(base.rolls)+tr(' Rollen. Mit gewählten Eingaben: ',' rolls. With current inputs: ')+format.format(result.rolls)+tr(' Rollen. Pro Rolle passen ',' rolls. Each roll yields ')+format.format(result.stripsPerRoll)+tr(' ganze Bahnen. Schon eine kleine Zugabe kann diese Anzahl reduzieren.',' full drops. Even a small trim allowance can reduce this number.')}
 if(key==='concrete'&&Object.entries(data).some(([k,v])=>['length','width','thickness'].includes(k)&&v>100))$('calculationHint').textContent=tr('Sehr großes Maß – bitte Einheiten prüfen (Meter, nicht Zentimeter).','Very large dimension – check units (metres, not centimetres).');
 $('result').textContent=Object.entries(result).filter(([k,v])=>labels[k]&&typeof v==='number').map(([k,v])=>labels[k][lng]+': '+format.format(v)).join('\n');
 const model=estimateSketch(key,data,result);
 $('diagramPanel').hidden=!model;
 currentSketch=renderEstimateSketch($('diagram'),model,langCode());
 try{currentMaterialRows=estimateMaterialRows(key,data,result,langCode())}catch{currentMaterialRows=[]}
 $('transferMaterial').hidden=currentMaterialRows.length===0;
 return result;
 }catch(err){$('result').textContent=tr('Ungültige Eingabe: ','Invalid input: ')+friendlyError(err,$('chooser').value);$('calculationHint').textContent='';$('diagramPanel').hidden=true;currentSketch=null;currentMaterialRows=[];$('transferMaterial').hidden=true;$('diagram').replaceChildren();return null}
}
function langCode(){return lng?'en':'de'}
function inform(message){$('message').textContent=message}
function safely(action){try{action()}catch(e){inform(tr('Nicht möglich: ','Unable to complete: ')+friendlyError(e,$('chooser').value))}}
function download(content,mime,name){const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function restore(raw){const p=parseProject(raw);$('chooser').value=p.calculator;renderFields(p.inputs);inform(tr('Projekt geladen.','Project loaded.'))}
$('search').addEventListener('input',renderDirectory);$('group').addEventListener('change',renderDirectory);
$('form').addEventListener('submit',e=>{e.preventDefault();calculate()});
$('form').addEventListener('input',()=>calculate());
$('chooser').addEventListener('change',()=>renderFields());
$('lang').addEventListener('change',()=>render(getData()));
$('save').addEventListener('click',()=>safely(()=>{const p=createProject();localStorage.setItem(storagePrefix+p.calculator,JSON.stringify(p));inform(tr('Entwurf lokal gespeichert.','Draft saved locally.'))}));
$('load').addEventListener('click',()=>safely(()=>{const raw=localStorage.getItem(storagePrefix+$('chooser').value);if(!raw){inform(tr('Kein gespeicherter Entwurf vorhanden.','No saved draft found.'));return}restore(raw)}));
$('clear').addEventListener('click',()=>safely(()=>{localStorage.removeItem(storagePrefix+$('chooser').value);inform(tr('Lokaler Entwurf entfernt.','Local draft removed.'))}));
$('exportJson').addEventListener('click',()=>safely(()=>{const p=createProject();download(JSON.stringify(p,null,2),'application/json',p.calculator+'.json');inform(tr('Projektdatei erstellt.','Project file created.'))}));
$('importJson').addEventListener('click',()=>$('projectFile').click());
$('projectFile').addEventListener('change',async()=>{const file=$('projectFile').files?.[0];if(!file)return;try{if(file.size>100000)throw new Error('File too large');restore(await file.text())}catch(e){inform(tr('Projektdatei ungültig: ','Invalid project file: ')+friendlyError(e,$('chooser').value))}finally{$('projectFile').value=''}});
$('exportCsv').addEventListener('click',()=>safely(()=>{const project=createProject(),result=compute(project.calculator,project.inputs);const rows=[[tr('Position','Item'),tr('Wert','Value')],...Object.entries(result).filter(([k,v])=>labels[k]&&typeof v==='number').map(([k,v])=>[labels[k][lng],lng?String(v):String(v).replace('.',',')])];const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(lng?',':';')).join('\r\n');download('\ufeff'+csv,'text/csv;charset=utf-8',project.calculator+'.csv')}));
$('transferMaterial').addEventListener('click',()=>safely(()=>{createProject();calculate();if(!currentMaterialRows.length)return;const list=appendMaterialRows(loadStoredMaterialList(localStorage),currentMaterialRows);saveStoredMaterialList(localStorage,list);inform(currentMaterialRows.length+' '+tr(currentMaterialRows.length===1?'Position übernommen. Materialliste enthält jetzt ':'Positionen übernommen. Materialliste enthält jetzt ',currentMaterialRows.length===1?'item added. Material list now contains ':'items added. Material list now contains ')+list.rows.length+' '+tr(list.rows.length===1?'Position.':'Positionen.',list.rows.length===1?'item.':'items.'))}));
$('downloadSvg').addEventListener('click',()=>safely(()=>{createProject();calculate();if(currentSketch)download(new XMLSerializer().serializeToString(currentSketch),'image/svg+xml',$('chooser').value+'-skizze.svg')}));
$('print').addEventListener('click',()=>safely(()=>{createProject();calculate();window.print()}));
render();

document.documentElement.dataset.appReady="true";window.dispatchEvent(new Event("hani-app-ready"));
