import {decimal} from './hani-plan-model-oss-626df222a63c.js';
// Preliminary arithmetic under user-entered plan limits. Does not determine which
// edition of the BauNVO applies, classify structures, or decide planning permission.
export const ZONING_RANGES={land:[10,100000],main:[0,150000],ancillary:[0,150000],floor:[0,5000000],grz:[0,1],gfz:[0,5],totalLimit:[0,1],plotW:[.1,1000],plotD:[.1,1000],buildingW:[.1,1000],buildingD:[.1,1000]};
export function zoningExample(){return {version:1,projekt:'Beispiel / Example',land:600,main:180,ancillary:0,floor:360,grz:.4,gfz:.8,useCustomLimit:false,totalLimit:.6,useDimensions:false,plotW:30,plotD:20,buildingW:15,buildingD:12}}
function invalid(code,field){const e=new RangeError(code);e.code=code;e.field=field;throw e}
export function normalizeZoning(p){
 if(!p||p.version!==1||typeof p.projekt!=='string'||!p.projekt.trim()||p.projekt.length>120)invalid('project','projekt');
 if(typeof p.useCustomLimit!=='boolean'||typeof p.useDimensions!=='boolean')invalid('project','project');
 const out={version:1,projekt:p.projekt,useCustomLimit:p.useCustomLimit,useDimensions:p.useDimensions};
 const defaults=zoningExample();
 for(const [key,range]of Object.entries(ZONING_RANGES)){
  const inactive=(!out.useCustomLimit&&key==='totalLimit')||(!out.useDimensions&&['plotW','plotD','buildingW','buildingD'].includes(key))||(out.useDimensions&&['land','main'].includes(key));
  if(inactive){try{out[key]=decimal(p[key],...range,key)}catch{out[key]=defaults[key]}}
  else out[key]=decimal(p[key],...range,key);
 }
 if(out.useDimensions){out.land=decimal(out.plotW*out.plotD,...ZONING_RANGES.land,'land');out.main=decimal(out.buildingW*out.buildingD,...ZONING_RANGES.main,'main')}
 return out;
}
const rounded=n=>Math.round(n*1e9)/1e9;
export function calculateZoning(input){
 const p=normalizeZoning(input);
 const standardTotalLimit=Math.max(p.grz,Math.min(p.grz*1.5,.8));
 const totalLimit=p.useCustomLimit?p.totalLimit:standardTotalLimit;
 const metrics=[
  {id:'main',area:p.main,ratio:p.main/p.land,limit:p.grz},
  {id:'total',area:p.main+p.ancillary,ratio:(p.main+p.ancillary)/p.land,limit:totalLimit},
  {id:'floor',area:p.floor,ratio:p.floor/p.land,limit:p.gfz}
 ].map(x=>{
  const remaining=rounded(x.limit*p.land-x.area);
  return {...x,ratio:rounded(x.ratio),limit:rounded(x.limit),remaining,within:remaining>=0};
 });
 const plot={width:p.useDimensions?p.plotW:Math.sqrt(p.land),depth:p.useDimensions?p.plotD:Math.sqrt(p.land)};
 const building={width:p.useDimensions?p.buildingW:Math.sqrt(p.main),depth:p.useDimensions?p.buildingD:Math.sqrt(p.main)};
 const fit=building.width<=plot.width+1e-8&&building.depth<=plot.depth+1e-8;
 return {metrics,land:p.land,main:p.main,ancillary:p.ancillary,floor:p.floor,standardTotalLimit:rounded(standardTotalLimit),totalLimit:rounded(totalLimit),plot,building,fit,usesDimensions:p.useDimensions,uncoveredArea:rounded(p.land-p.main-p.ancillary)};
}
export function readZoning(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>24000)invalid('project','project');
 let value;try{value=JSON.parse(raw)}catch{invalid('project','project')}
 return normalizeZoning(value);
}
export function anonymousZoning(input){return {...normalizeZoning(input),projekt:'Hani Plan'}}
export const ZONING_STORAGE_KEY='hanitools-hani-plan:zoning-v1';
