// Public architecture planning model, metres and square metres.
// A room's functional area classification and WoFlV eligibility are independent.
// No geometry or name is sent to a server by this module.
export const ROOM_TYPES=['wohnflaeche','nutzflaeche','verkehrsflaeche','technikflaeche'];
export const HEIGHT_MODES=['uniform','partial'];
export const LIVING_TYPES=['included','excluded','outdoor','unheated'];
export const MAX_ROOMS=100;
export const MODEL_VERSION=1;
function fail(code,field,index){const e=new RangeError(code);e.code=code;e.field=field;e.index=index;throw e}
export function decimal(value,min,max,field='value',index){
 if(typeof value==='string'){
  const trimmed=value.trim();
  if(!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(trimmed))fail('range',field,index);
  value=Number(trimmed.replace(',','.'));
 }
 if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)fail('range',field,index);
 return value;
}
function name(v,field,index,max=100){if(typeof v!=='string'||!v.trim()||v.length>max)fail('name',field,index);return v}
const round6=n=>Math.round(n*1e6)/1e6;
export function normalizeRoom(r,index){
 if(!r||typeof r!=='object'||Array.isArray(r))fail('room','room',index);
 if(!ROOM_TYPES.includes(r.kategorie))fail('category','kategorie',index);
 const wohnart=r.wohnart??(r.kategorie==='wohnflaeche'?'included':'excluded');
 if(!LIVING_TYPES.includes(wohnart))fail('category','wohnart',index);
 const unter1=decimal(r.unter1??0,0,10000,'unter1',index),unter2=decimal(r.unter2??0,0,10000,'unter2',index);
 // Legacy version-1 files used manual deductions without an explicit mode.
 const hoehenmodus=r.hoehenmodus??(unter1>0||unter2>0?'partial':'uniform');
 if(!HEIGHT_MODES.includes(hoehenmodus))fail('category','hoehenmodus',index);
 const room={
  id:name(r.id,'id',index,64),name:name(r.name,'name',index),kategorie:r.kategorie,
  x:decimal(r.x,-1000,1000,'x',index),y:decimal(r.y,-1000,1000,'y',index),
  breite:decimal(r.breite,.1,100,'breite',index),tiefe:decimal(r.tiefe,.1,100,'tiefe',index),
  hoehe:decimal(r.hoehe,.1,20,'hoehe',index),wohnart,hoehenmodus,unter1,unter2,
  balkonProzent:decimal(r.balkonProzent??25,0,50,'balkonProzent',index)
 };
 const a=room.breite*room.tiefe;
 if(room.wohnart==='included'&&room.hoehenmodus==='partial'&&room.unter1+room.unter2>a+1e-8)fail('subareas','unter2',index);
 return room;
}
export function normalizePlan(value){
 if(!value||value.version!==MODEL_VERSION||!Array.isArray(value.raeume)||!value.raeume.length||value.raeume.length>MAX_ROOMS)fail('project','project');
 const raeume=value.raeume.map(normalizeRoom);
 if(new Set(raeume.map(r=>r.id)).size!==raeume.length)fail('duplicate','id');
 return {version:MODEL_VERSION,projekt:name(value.projekt,'projekt',undefined,120),konstruktionsProzent:decimal(value.konstruktionsProzent??0,0,100,'konstruktionsProzent'),raeume};
}
export function calculateAreas(input){
 const plan=normalizePlan(input);
 const rows=plan.raeume.map(r=>{
  const area=r.breite*r.tiefe;
  // Height-based partial areas are disjoint and measured by the user.
  // Outdoor and unheated cases have a separate allocation, never double-discounted.
  // For a uniformly high room, § 4 WoFlV height tiers apply to the whole footprint.
  // For sloped/variable ceilings, measured non-overlapping subareas take precedence;
  // the schematic room height is not applied a second time.
  const effectiveUnder1=r.wohnart==='included'?(r.hoehenmodus==='partial'?r.unter1:r.hoehe<1?area:0):0;
  const effectiveUnder2=r.wohnart==='included'?(r.hoehenmodus==='partial'?r.unter2:r.hoehe>=1&&r.hoehe<2?area:0):0;
  const living=r.wohnart==='excluded'?0:r.wohnart==='outdoor'?area*r.balkonProzent/100:r.wohnart==='unheated'?area*.5:Math.max(0,area-effectiveUnder1-effectiveUnder2*.5);
  const dinType=r.wohnart==='outdoor'?'outdoor':r.kategorie==='technikflaeche'?'tf':r.kategorie==='verkehrsflaeche'?'vf':'nuf';
  return {id:r.id,name:r.name,kategorie:r.kategorie,wohnart:r.wohnart,hoehenmodus:r.hoehenmodus,effectiveUnder1:round6(effectiveUnder1),effectiveUnder2:round6(effectiveUnder2),area:round6(area),livingArea:round6(living),deduction:round6(area-living),dinType,perimeter:round6(2*(r.breite+r.tiefe))};
 });
 const sum=(key,predicate=()=>true)=>round6(rows.filter(predicate).reduce((s,r)=>s+r[key],0));
 const nuf=sum('area',r=>r.dinType==='nuf'),tf=sum('area',r=>r.dinType==='tf'),vf=sum('area',r=>r.dinType==='vf');
 const nrf=round6(nuf+tf+vf),kgf=round6(nrf*plan.konstruktionsProzent/100);
 return {rows,livingArea:sum('livingArea'),nuf,tf,vf,nrf,kgf,bgf:round6(nrf+kgf),outdoorArea:sum('area',r=>r.dinType==='outdoor'),totalArea:sum('area'),perimeter:sum('perimeter')};
}
export function readPlan(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)fail('project','project');
 let parsed;try{parsed=JSON.parse(raw)}catch{fail('project','project')}
 return normalizePlan(parsed);
}
export function examplePlan(){
 return {version:1,projekt:'Beispiel / Example',konstruktionsProzent:0,raeume:[
  {id:'r1',name:'Wohnen',kategorie:'wohnflaeche',x:0,y:0,breite:5,tiefe:4,hoehe:2.5,wohnart:'included',hoehenmodus:'uniform',unter1:0,unter2:0,balkonProzent:25},
  {id:'r2',name:'Dachzimmer',kategorie:'wohnflaeche',x:5,y:0,breite:4,tiefe:3,hoehe:2.5,wohnart:'included',hoehenmodus:'partial',unter1:4,unter2:4,balkonProzent:25},
  {id:'r3',name:'Balkon',kategorie:'wohnflaeche',x:0,y:4,breite:3,tiefe:2,hoehe:2.5,wohnart:'outdoor',hoehenmodus:'uniform',unter1:0,unter2:0,balkonProzent:25}
 ]};
}
export function anonymizePlan(value){
 const p=normalizePlan(value);
 return {...p,projekt:'Hani Plan',raeume:p.raeume.map((r,i)=>({...r,id:'r'+(i+1),name:'Raum / Room '+(i+1)}))};
}
export const PLAN_STORAGE_KEY='hanitools-hani-plan:room-model-v1';
