export const MATERIAL_LIST_KEY='hanitools-material-list:v1';
export const COMPARISON_TRANSFER_KEY='hanitools-material-list:comparison';
export const MAX_MATERIAL_ROWS=100;
const text=(v,max,label)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw new RangeError('Invalid '+label);return v.trim()};
function quantity(v){if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1000000)throw new RangeError('Invalid quantity');return v}
export function emptyMaterialList(){return {schema:'hanitools-material-list',version:1,name:'Materialliste',rows:[]}}
export function normalizeMaterialList(value){
 if(!value||value.schema!=='hanitools-material-list'||value.version!==1||!Array.isArray(value.rows)||value.rows.length>MAX_MATERIAL_ROWS)throw new RangeError('Invalid material list');
 return {schema:value.schema,version:value.version,name:text(value.name,100,'list name'),rows:value.rows.map(r=>{
  if(!r||typeof r!=='object'||Array.isArray(r))throw new RangeError('Invalid row');
  return {name:text(r.name,120,'material name'),quantity:quantity(r.quantity),unit:text(r.unit,24,'unit'),note:typeof r.note==='string'&&r.note.length<=240?r.note:'',source:typeof r.source==='string'&&r.source.length<=80?r.source:''};
 })};
}
export function readMaterialList(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('Invalid file size');
 return normalizeMaterialList(JSON.parse(raw));
}
export function appendMaterialRows(list,rows){
 if(!Array.isArray(rows))throw new RangeError('Invalid rows');
 const normalized=normalizeMaterialList(list);
 return normalizeMaterialList({...normalized,rows:[...normalized.rows,...rows]});
}
const spec={
 concrete:[['orderM3','Beton','Concrete','m³']],
 screed:[['bags','Estrichsäcke','Screed bags','Stk','bagKg','kg']],
 masonry:[['orderBlocks','Mauersteine','Masonry blocks','Stk']],
 paving:[['orderStones','Pflastersteine','Pavers','Stk'],['compactedLayerM3','Verdichtetes Schichtvolumen','Compacted layer volume','m³']],
 paint:[['containers','Farbgebinde','Paint containers','Stk','containerL','l']],
 timber:[['stockCount','Holz in Handelslänge','Timber stock lengths','Stk','stockLength','m']],
 excavation:[['looseM3','Aushub (lose)','Excavation (loose)','m³']],
 plaster:[['bags','Putzsäcke','Plaster bags','Stk','bagKg','kg']],
 insulationBoards:[['packages','Dämmplattenpakete','Insulation packs','Stk','boardsPerPack','Stk']],
 bulkAggregate:[['orderTonnes','Schüttgut','Bulk aggregate','t']],
 membraneRolls:[['rolls','Abdichtungsrollen','Membrane rolls','Stk','rollLengthM','m']],
 floorCovering:[['packages','Bodenbelagspakete','Flooring packs','Stk','packM2','m²']],
 jointSealant:[['cartridges','Fugendichtstoffkartuschen','Sealant cartridges','Stk','cartridgeMl','ml']],
 wallpaper:[['rolls','Tapetenrollen','Wallpaper rolls','Stk','rollLengthM','m']],
 decking:[['orderBoards','Terrassendielen','Decking boards','Stk','boardLengthM','m']],
 skirting:[['stockCount','Sockelleisten','Skirting boards','Stk','stockLengthM','m']],
 gutter:[['stockCount','Dachrinnenstücke','Gutter lengths','Stk','stockLengthM','m'],['connectors','Rinnenverbinder ohne Reserve','Gutter connectors excl. reserve','Stk'],['brackets','Rinnenhalter ohne Reserve','Gutter brackets excl. reserve','Stk']],
 fence:[['orderPanels','Zaunfelder inkl. Reserve','Fence panels incl. reserve','Stk'],['posts','Pfosten ohne Reserve','Posts excl. reserve','Stk']]
};
export function estimateMaterialRows(key,data,result,lang='de'){
 const fields=Object.hasOwn(spec,key)?spec[key]:[];const en=lang==='en';
 return fields.filter(([k])=>typeof result?.[k]==='number'&&Number.isFinite(result[k])&&result[k]>0)
 .map(([field,deName,enName,unit,detail,detailUnit])=>({name:en?enName:deName,quantity:quantity(Number(result[field].toPrecision(12))),unit:en&&unit==='Stk'?'pcs':unit,note:detail&&typeof data[detail]==='number'?String(data[detail])+' '+detailUnit+(en?' each':' je Einheit'):'',source:key}));
}
export function loadStoredMaterialList(storage){
 const raw=storage.getItem(MATERIAL_LIST_KEY);
 return raw===null?emptyMaterialList():readMaterialList(raw);
}
export function saveStoredMaterialList(storage,list){
 storage.setItem(MATERIAL_LIST_KEY,JSON.stringify(normalizeMaterialList(list)));
}
export function toSupplierComparison(list){
 const p=normalizeMaterialList(list);
 if(!p.rows.length)throw new RangeError('Material list is empty');
 return {items:p.rows.map(r=>({name:r.name,unit:r.unit,quantity:String(Math.round(r.quantity*1000)/1000),priceA:'',priceB:''})),vendorA:{name:'Anbieter A',discount:'0',shipping:'0'},vendorB:{name:'Anbieter B',discount:'0',shipping:'0'}};
}

const sources={
 'studio-sheet-cut':['Plattenzuschnitt','Sheet cutting'],
 'studio-cabinet':['Schrankplaner','Cabinet planner'],
 'studio-wall':['Wandaufbau','Wall assembly'],
 'studio-carport':['Carportplaner','Carport planner'],
 'studio-roof':['Dachplaner','Roof planner'],
 'timber-frame':['Holzrahmenbau','Timber framing'],
 concrete:['Beton','Concrete'],screed:['Estrich','Screed'],masonry:['Mauerwerk','Masonry'],paving:['Pflaster','Paving'],paint:['Farbe','Paint'],timber:['Holzbedarf','Timber'],excavation:['Aushub','Excavation'],plaster:['Putz','Plaster'],insulationBoards:['Dämmplatten','Insulation boards'],bulkAggregate:['Schüttgut','Bulk aggregate'],membraneRolls:['Abdichtungsbahnen','Membrane rolls'],floorCovering:['Bodenbelag','Flooring'],jointSealant:['Fugendichtstoff','Sealant'],wallpaper:['Tapete','Wallpaper'],decking:['Terrassendielen','Decking'],skirting:['Sockelleisten','Skirting boards'],gutter:['Dachrinnenbedarf','Gutter quantities'],fence:['Zaunelemente','Fence panels'],'timber-cut':['Holz-Zuschnitt','Timber cutting plan']
};
export function materialSourceLabel(source,lang='de'){return Object.hasOwn(sources,source)?sources[source][lang==='en'?1:0]:source;}
export function materialCountLabel(count,lang='de'){return count+' '+(lang==='en'?(count===1?'item':'items'):(count===1?'Position':'Positionen'));}
