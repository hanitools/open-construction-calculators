// Official statutory table § 35(1) HOAI, checked 2026-12-13:
// https://www.gesetze-im-internet.de/hoai_2013/__35.html
// Each row contains eligible costs and the six adjoining zone boundary values (EUR).
// The five zones share their adjacent endpoints. This calculator covers buildings only.
import {decimal} from './hani-plan-model-oss-626df222a63c.js';
export const FEE_TABLE=[
 [25000,3120,3657,4339,5412,6094,6631],
 [35000,4217,4942,5865,7315,8237,8962],
 [50000,5804,6801,8071,10066,11336,12333],
 [75000,8342,9776,11601,14469,16293,17727],
 [100000,10790,12644,15005,18713,21074,22928],
 [150000,15500,18164,21555,26883,30274,32938],
 [200000,20037,23480,27863,34751,39134,42578],
 [300000,28750,33692,39981,49864,56153,61095],
 [500000,45232,53006,62900,78449,88343,96118],
 [750000,64666,75781,89927,112156,126301,137416],
 [1000000,83182,97479,115675,144268,162464,176761],
 [1500000,119307,139813,165911,206923,233022,253527],
 [2000000,153965,180428,214108,267034,300714,327177],
 [3000000,220161,258002,306162,381843,430003,467843],
 [5000000,343879,402984,478207,596416,671640,730744],
 [7500000,493923,578816,686862,856648,964694,1049587],
 [10000000,638277,747981,887604,1107012,1246635,1356339],
 [15000000,915129,1072416,1272601,1587176,1787360,1944648],
 [20000000,1180414,1383298,1641513,2047281,2305496,2508380],
 [25000000,1436874,1683837,1998153,2492079,2806395,3053358],
];
export const BUILDING_PHASES=[2,7,15,3,25,10,4,32,2];
export const HOAI_RANGES={eligibleCosts:[25000,25000000],expensesPercent:[0,30],vatPercent:[0,30]};
export function hoaiExample(){return {version:1,projekt:'Beispiel / Example',eligibleCosts:500000,zone:3,rate:'middle',phases:[1,2,3,4,5,6,7,8,9],expensesPercent:5,vatPercent:19}}
function fail(code,field){const e=new RangeError(code);e.code=code;e.field=field;throw e}
function hundredths(n,field){const q=Math.round(n*100);if(Math.abs(n*100-q)>Math.max(1e-5,Math.abs(n*100)*Number.EPSILON*4))fail('precision',field);return q}
export function normalizeHoai(p){
 if(!p||p.version!==1||typeof p.projekt!=='string'||!p.projekt.trim()||p.projekt.length>120)fail('project','projekt');
 const out={version:1,projekt:p.projekt};
 for(const[key,r]of Object.entries(HOAI_RANGES)){out[key]=decimal(p[key],...r,key);hundredths(out[key],key)}
 out.zone=Number(p.zone);if(!Number.isInteger(out.zone)||out.zone<1||out.zone>5)fail('zone','zone');
 if(!['lower','middle','upper'].includes(p.rate))fail('rate','rate');out.rate=p.rate;
 if(!Array.isArray(p.phases)||!p.phases.length||p.phases.length>9||p.phases.some(n=>!Number.isInteger(n)||n<1||n>9)||new Set(p.phases).size!==p.phases.length)fail('phases','phases');
 out.phases=[...p.phases].sort((a,b)=>a-b);return out;
}
const divRound=(a,b)=>(a+b/2n)/b;
export function calculateHoai(input){
 const p=normalizeHoai(input),cost=BigInt(hundredths(p.eligibleCosts,'eligibleCosts'));
 let high=FEE_TABLE.findIndex(r=>BigInt(r[0])*100n>=cost);if(high<0)fail('range','eligibleCosts');
 const lower=FEE_TABLE[Math.max(0,high-1)],upper=FEE_TABLE[high];
 const loCost=BigInt(lower[0])*100n,hiCost=BigInt(upper[0])*100n;
 let den=hiCost-loCost||1n;
 const numerator=i=>loCost===hiCost?BigInt(upper[i])*100n:BigInt(lower[i])*100n*den+(cost-loCost)*BigInt(upper[i]-lower[i])*100n;
 const lowNum=numerator(p.zone),highNum=numerator(p.zone+1);
 const share=p.phases.reduce((s,i)=>s+BUILDING_PHASES[i-1],0);
 const selectedNum=p.rate==='lower'?lowNum*2n:p.rate==='upper'?highNum*2n:lowNum+highNum;
 const selected=divRound(selectedNum*BigInt(share),den*200n);
 const expenses=divRound(selected*BigInt(hundredths(p.expensesPercent,'expensesPercent')),10000n),net=selected+expenses;
 const vat=divRound(net*BigInt(hundredths(p.vatPercent,'vatPercent')),10000n);
 return {share,fullLowerCents:Number(divRound(lowNum,den)),fullUpperCents:Number(divRound(highNum,den)),fullMiddleCents:Number(divRound(lowNum+highNum,den*2n)),phaseLowerCents:Number(divRound(lowNum*BigInt(share),den*100n)),phaseUpperCents:Number(divRound(highNum*BigInt(share),den*100n)),selectedCents:Number(selected),expensesCents:Number(expenses),netCents:Number(net),vatCents:Number(vat),grossCents:Number(net+vat),lowerSupport:lower[0],upperSupport:upper[0]};
}
export function readHoai(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>24000)fail('project','project');let p;try{p=JSON.parse(raw)}catch{fail('project','project')}return normalizeHoai(p)}
export function anonymousHoai(input){return {...normalizeHoai(input),projekt:'Hani Plan'}}

export const HOAI_TRANSFER_KEY='hanitools-hani-plan:hoai-proposal-v1';
export function hoaiTransfer(cents){
 if(!Number.isSafeInteger(cents)||cents<2500000||cents>2500000000)fail('range','eligibleCosts');
 return {version:1,eligibleCosts:cents/100};
}
export function readHoaiTransfer(raw){
 if(typeof raw!=='string'||raw.length>256)fail('project','eligibleCosts');
 let p;try{p=JSON.parse(raw)}catch{fail('project','eligibleCosts')}
 if(!p||p.version!==1||typeof p.eligibleCosts!=='number'||Object.keys(p).length!==2)fail('project','eligibleCosts');
 return hoaiTransfer(hundredths(p.eligibleCosts,'eligibleCosts'));
}
