import {decimal} from './hani-plan-model-oss-626df222a63c.js';
// Early net budget range using user-entered example rates; not a DIN 276 estimate.
// Use integer hundredths and BigInt to allocate rounded euro cents exactly.
export const COST_GROUPS=['200','300','400','500','600','700'];
export const COST_RANGES={bgf:[10,100000],rateLow:[1,100000],rate:[1,100000],rateHigh:[1,100000],land:[0,10000000000],finance:[0,10000000000],technicalShare:[0,100]};
function fail(code,field,detail){const e=new RangeError(code);e.code=code;e.field=field;e.detail=detail;throw e}
export function costExample(){return {version:1,projekt:'Beispiel / Example',bgf:200,rateLow:2500,rate:3000,rateHigh:3500,land:0,finance:0,technicalShare:50,shares:{200:3,300:55,400:20,500:5,600:2,700:15}}}
function hundredths(x,field){const q=Math.round(x*100);if(Math.abs(x*100-q)>Math.max(1e-5,Math.abs(x*100)*Number.EPSILON*4))fail('precision',field);return q}
export function normalizeCost(input){
 if(!input||input.version!==1||typeof input.projekt!=='string'||!input.projekt.trim()||input.projekt.length>120)fail('project','projekt');
 const p={version:1,projekt:input.projekt};
 for(const[key,range]of Object.entries(COST_RANGES)){p[key]=decimal(input[key],...range,key);hundredths(p[key],key)}
 if(p.rateLow>p.rate||p.rate>p.rateHigh)fail('rangeOrder','rate');
 if(!input.shares||typeof input.shares!=='object')fail('shares','shares');
 let sum=0;p.shares={};
 for(const group of COST_GROUPS){p.shares[group]=decimal(input.shares[group],0,100,group);sum+=hundredths(p.shares[group],group)}
 if(sum!==10000)fail('shareTotal','shares',sum/100);
 return p;
}
const divRound=(a,b)=>(a+b/2n)/b;
function safeNumber(x){const n=Number(x);if(!Number.isSafeInteger(n))fail('overflow','rate');return n}
function allocate(total,shares){
 const rows=COST_GROUPS.map(group=>{const exact=total*BigInt(hundredths(shares[group],group));return {group,amount:exact/10000n,remainder:exact%10000n}});
 let delta=total-rows.reduce((s,r)=>s+r.amount,0n);
 const order=[...rows].sort((a,b)=>a.remainder===b.remainder?Number(a.group)-Number(b.group):a.remainder>b.remainder?-1:1);
 for(const r of order){if(delta<=0n)break;r.amount++;delta--}
 return rows.map(r=>({group:r.group,cents:safeNumber(r.amount)}));
}
export function calculateCost(input){
 const p=normalizeCost(input),area=BigInt(hundredths(p.bgf,'bgf'));
 const cents=rate=>divRound(area*BigInt(hundredths(rate,'rate')),100n);
 const low=cents(p.rateLow),base=cents(p.rate),high=cents(p.rateHigh);
 const extra=BigInt(hundredths(p.land,'land'))+BigInt(hundredths(p.finance,'finance'));
 const lower=allocate(low,p.shares),upper=allocate(high,p.shares);
 const rows=allocate(base,p.shares).map((r,i)=>({...r,lowCents:lower[i].cents,highCents:upper[i].cents}));
 const byGroup=Object.fromEntries(rows.map(r=>[r.group,r.cents]));
 // Editable planning proposal only: do not claim a verified §33 HOAI fee basis.
 const proposal=BigInt(byGroup['300'])+divRound(BigInt(byGroup['400'])*BigInt(hundredths(p.technicalShare,'technicalShare')),10000n);
 return {baseCents:safeNumber(base),lowCents:safeNumber(low),highCents:safeNumber(high),extraCents:safeNumber(extra),totalCents:safeNumber(base+extra),totalLowCents:safeNumber(low+extra),totalHighCents:safeNumber(high+extra),groups:rows,hoaiProposalCents:safeNumber(proposal)};
}
export function readCost(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>24000)fail('project','project');let p;try{p=JSON.parse(raw)}catch{fail('project','project')}return normalizeCost(p)}
export function anonymousCost(input){return {...normalizeCost(input),projekt:'Hani Plan'}}
export const COST_STORAGE_KEY='hanitools-hani-plan:cost-v1';
// Handoff contains only one derived number; not a project name or room geometry.
export const BGF_TRANSFER_KEY='hanitools-hani-plan:bgf-transfer-v1';
export function bgfTransfer(value){
 const bgf=decimal(value,...COST_RANGES.bgf,'bgf');
 return {version:1,bgf:Math.round(bgf*100)/100};
}
export function readBgfTransfer(raw){
 if(typeof raw!=='string'||raw.length>256)fail('project','bgf');
 let p;try{p=JSON.parse(raw)}catch{fail('project','bgf')}
 if(!p||p.version!==1||typeof p.bgf!=='number'||Object.keys(p).length!==2)fail('project','bgf');
 return bgfTransfer(p.bgf);
}

