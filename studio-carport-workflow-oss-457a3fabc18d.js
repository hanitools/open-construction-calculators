// Local intent parser and estimate proposal. No network/AI calls or regional price claims.
// External assistants can return the narrow versioned intent schema; users check it.
import {calculateCarport,normalizeCarport,exampleCarport} from './studio-carport-oss-6b8835aeab37.js';
export const WORKFLOW_KEY='hanitools-studio-carport-workflow:v1';
export const WORKFLOW_CARPORT_TRANSFER_KEY='hanitools-studio-carport-workflow:carport-transfer-v1';
const INTENT_FIELDS=['spanMm','lengthMm','kind','pitchDeg','postPairs','postClearMm','eaveMm','vergeMm'];
const ranges={spanMm:[500,30000],lengthMm:[500,50000],pitchDeg:[1,60],postPairs:[2,20],postClearMm:[500,10000],eaveMm:[0,2000],vergeMm:[0,2000]};
const round=n=>Math.round(n*1000)/1000;
const number=s=>Number(String(s).replace(',','.'));
function bounded(k,v){if(k==='kind'){if(!['mono','gable'].includes(v))throw new RangeError(k);return v}const [lo,hi]=ranges[k];if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi||(k!=='pitchDeg'&&!Number.isInteger(v))||(k==='pitchDeg'&&Math.abs(v*100-Math.round(v*100))>1e-7))throw new RangeError(k);return v}
export function normalizeIntent(v){
 if(!v||v.schema!=='hanitools-carport-intent'||v.version!==1||!v.parameters||typeof v.parameters!=='object'||Array.isArray(v.parameters))throw new RangeError('intent schema');
 const parameters={};for(const k of Object.keys(v.parameters)){if(!INTENT_FIELDS.includes(k))throw new RangeError('unknown field: '+k);parameters[k]=bounded(k,v.parameters[k])}
 return {schema:v.schema,version:1,parameters};
}
export function parseCarportText(text){
 if(typeof text!=='string'||text.length>2000)throw new RangeError('description');
 const s=text.toLowerCase().replace(/\s+/g,' '),parameters={},warnings=[];
 const parseLength=(v,u)=>Math.round(number(v)*(u==='mm'?1:u==='cm'?10:1000));
 const add=(k,v)=>{try{bounded(k,v);parameters[k]=v}catch{warnings.push(k)}};
 const dim=s.match(/(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\s*[×x]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b/);
 if(dim){add('spanMm',parseLength(dim[1],dim[2]||dim[4]));add('lengthMm',parseLength(dim[3],dim[4]));warnings.push('dimensionOrder')}
 const named={spanMm:'breite|breit|width',lengthMm:'länge|laenge|lang|length',postClearMm:'pfostenhöhe|pfostenhoehe|post height',eaveMm:'traufüberstand|trau füberstand|traufueberstand|eave overhang',vergeMm:'ortgangüberstand|ortgangueberstand|verge overhang'};
 for(const [k,lab] of Object.entries(named)){const m=s.match(new RegExp('(?:'+lab+')\\s*[:=]?\\s*(\\d+(?:[.,]\\d+)?)\\s*(mm|cm|m)\\b'));if(m)add(k,parseLength(m[1],m[2]))}
 if(/pultdach|mono.pitch|shed roof/.test(s)&&/satteldach|gable/.test(s))warnings.push('ambiguousRoof');else if(/pultdach|mono.pitch|shed roof/.test(s))add('kind','mono');else if(/satteldach|gable/.test(s))add('kind','gable');
 const pitch=s.match(/(?:neigung|pitch)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*°?/)||s.match(/(\d+(?:[.,]\d+)?)\s*°/);if(pitch)add('pitchDeg',number(pitch[1]));
 const pairs=s.match(/(\d+)\s*(?:pfostenpaare|post pairs)/);if(pairs)add('postPairs',Number(pairs[1]));else{const posts=s.match(/(\d+)\s*(?:pfosten|posts)\b/);if(posts&&Number(posts[1])%2===0)add('postPairs',Number(posts[1])/2);else if(posts)warnings.push('postPairs')}
 return {intent:normalizeIntent({schema:'hanitools-carport-intent',version:1,parameters}),warnings};
}
export function applyCarportIntent(project,intent){return {...project,...normalizeIntent(intent).parameters}}
export function externalPrompt(description){if(typeof description!=='string'||description.length>2000)throw new RangeError('description');return 'Extrahiere ausschließlich ausdrücklich genannte geometrische Angaben aus dieser Carport-Beschreibung. Keine Werte erfinden, keine Querschnitte, Tragfähigkeit oder Preise empfehlen. Gib nur JSON aus, Schema {"schema":"hanitools-carport-intent","version":1,"parameters":{}}. Erlaubte Felder (fehlende weglassen): spanMm (Breite), lengthMm (Länge), kind ("mono" oder "gable"), pitchDeg (1–60), postPairs (2–20, nur wenn eindeutig gerade Pfostenanzahl), postClearMm, eaveMm, vergeMm. Längen in ganzen mm. Beschreibung: '+JSON.stringify(description)}
export function estimateRows(project){
 const r=calculateCarport(project),groups=new Map();for(const row of r.rows){const section=row.widthMm+' × '+row.depthMm+' mm',id='wood:'+section,old=groups.get(id)||{id,label:'Holz '+section,quantity:0,unit:'m'};old.quantity+=row.netMm/1000;groups.set(id,old)}
 return [...groups.values()].map(x=>({...x,quantity:round(x.quantity)})).concat({id:'roof',label:'Dachdeckung netto',quantity:round(r.roof.roofAreaM2),unit:'m²'});
}
// All monetary values are integer cents. Quantities are thousandths of units,
// multiplication rounds once per line. Markup uses own direct cost, not margin.
function decimalInput(v,min,max,precision,k){if((typeof v!=='string'&&typeof v!=='number')||!new RegExp('^\\d+(?:[.,]\\d{1,'+precision+'})?$').test(String(v).trim()))throw new RangeError(k);const x=number(v);if(!Number.isFinite(x)||x<min||x>max)throw new RangeError(k);return Math.round(x*10**precision)}
export function calculateEstimate(project,prices={},{allowance=0,hours='',hourly='',markup=0,tax=0}={}){
 const p=normalizeCarport(project),r=calculateCarport(p),rows=estimateRows(p),allowanceBp=decimalInput(allowance,0,100,2,'allowance'),markupBp=decimalInput(markup,0,300,2,'markup'),taxBp=decimalInput(tax,0,100,2,'tax');
 const missing=[];const priced=rows.map(x=>{const q=Math.round(x.quantity*1000*(10000+allowanceBp)/10000),raw=prices[x.id];let cents=null,amountCents=null;if(raw===undefined||raw===''){missing.push(x.id)}else{cents=decimalInput(raw,0,100000,2,'unit price');amountCents=Math.round(q*cents/1000)}return {...x,estimateQuantity:q/1000,unitPriceCents:cents,amountCents}});
 let laborCents=null;if(hours===''||hourly===''){missing.push('labor')}else{const h=decimalInput(hours,0,10000,2,'hours'),rate=decimalInput(hourly,0,10000,2,'hourly');laborCents=Math.round(h*rate/100)}
 const knownMaterialCents=priced.reduce((s,x)=>s+(x.amountCents??0),0),complete=missing.length===0;const directCents=complete?knownMaterialCents+laborCents:null,markupCents=complete?Math.round(directCents*markupBp/10000):null,netCents=complete?directCents+markupCents:null,taxCents=complete?Math.round(netCents*taxBp/10000):null;
 return {project:p,geometry:r,rows:priced,missing,complete,knownMaterialCents,laborCents,directCents,markupCents,netCents,taxCents,grossCents:complete?netCents+taxCents:null};
}
export function exampleWorkflow(){return {schema:'hanitools-carport-workflow',version:1,description:'',project:exampleCarport(),prices:{},allowance:'0',hours:'',hourly:'',markup:'0',tax:'0'}}
export function normalizeWorkflow(v){
 if(!v||v.schema!=='hanitools-carport-workflow'||v.version!==1||typeof v.description!=='string'||v.description.length>2000||!v.prices||typeof v.prices!=='object'||Array.isArray(v.prices))throw new RangeError('workflow');
 const project=normalizeCarport(v.project),prices={};for(const r of estimateRows(project)){const value=v.prices[r.id];if(value!==undefined&&value!==''){decimalInput(value,0,100000,2,'unit price');prices[r.id]=String(value)}}
 const p={schema:v.schema,version:1,description:v.description,project,prices,allowance:String(v.allowance??0),hours:String(v.hours??''),hourly:String(v.hourly??''),markup:String(v.markup??0),tax:String(v.tax??0)};calculateEstimate(project,prices,p);return p;
}
export function readWorkflow(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('file size');return normalizeWorkflow(JSON.parse(raw))}
