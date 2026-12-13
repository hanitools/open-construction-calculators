import {decimal} from './hani-plan-model-oss-1bca70435ccb.js';
// Straight, evenly spaced stair flight: geometry only, not a building-code or safety approval.
export const STAIR_RANGES={heightM:[.5,6],targetRiseCm:[12,21],widthM:[.6,3],stepLengthCm:[59,65],manualRisers:[0,60],availableRunM:[0,30]};
export function stairExample(){return {version:1,projekt:'Beispiel / Example',heightM:2.75,targetRiseCm:17.5,widthM:1,stepLengthCm:63,manualRisers:0,availableRunM:0}}
function fail(code,field){const e=new RangeError(code);e.code=code;e.field=field;throw e}
export function normalizeStair(p){
 if(!p||p.version!==1||typeof p.projekt!=='string'||!p.projekt.trim()||p.projekt.length>120)fail('project','projekt');
 const out={version:1,projekt:p.projekt};
 for(const[key,range]of Object.entries(STAIR_RANGES))out[key]=decimal(p[key],...range,key);
 if(!Number.isInteger(out.manualRisers)||out.manualRisers===1)fail('risers','manualRisers');
 return out;
}
export function calculateStair(input){
 const p=normalizeStair(input),heightCm=p.heightM*100;
 const risers=p.manualRisers||Math.round(heightCm/p.targetRiseCm),treads=risers-1;
 if(risers<2||risers>60)fail('risers','manualRisers');
 const riseCm=heightCm/risers,treadCm=p.stepLengthCm-2*riseCm;
 if(treadCm<=0)fail('tread','manualRisers');
 const runM=treads*treadCm/100,slopeDeg=Math.atan2(riseCm,treadCm)*180/Math.PI;
 // Dimensioned geometry: lower finished floor to upper finished floor.
 const points=[{x:0,y:0}];
 for(let i=0;i<risers;i++){points.push({x:i*treadCm/100,y:(i+1)*riseCm/100});if(i<treads)points.push({x:(i+1)*treadCm/100,y:(i+1)*riseCm/100})}
 const warnings=[];
 if(riseCm<14||riseCm>19)warnings.push('rise');
 if(treadCm<26||treadCm>32)warnings.push('tread');
 if(slopeDeg<24||slopeDeg>36)warnings.push('slope');
 if(p.widthM<.8)warnings.push('width');
 if(risers>18)warnings.push('landing');
 if(p.availableRunM>0&&runM>p.availableRunM+1e-9)warnings.push('space');
 return {risers,treads,riseCm,treadCm,runM,slopeDeg,heightM:p.heightM,widthM:p.widthM,stepLengthCm:2*riseCm+treadCm,comfortCm:treadCm-riseCm,safetyCm:treadCm+riseCm,availableRunM:p.availableRunM,remainingRunM:p.availableRunM>0?p.availableRunM-runM:null,points,warnings};
}
export function readStair(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>24000)fail('project','project');
 let p;try{p=JSON.parse(raw)}catch{fail('project','project')}
 return normalizeStair(p);
}
export function anonymousStair(p){return {...normalizeStair(p),projekt:'Hani Plan'}}
export const STAIR_STORAGE_KEY='hanitools-hani-plan:stair-v1';
