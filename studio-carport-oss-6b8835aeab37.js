// Original open-sided rectangular carport quantity model, reusing roof geometry.
// Axis lengths and entered cross-sections are schematic, not structural sizing.
import {normalizeStudioRoof,calculateStudioRoof,roofCutProposal} from './studio-roof-oss-e7ed60a0654e.js';
export const CARPORT_STORAGE_KEY='hanitools-studio-carport:v1';
export const CARPORT_CUT_TRANSFER_KEY='hanitools-studio-carport:cut-transfer-v1';
const int=(v,min,max,key)=>{if((typeof v!=='number'&&typeof v!=='string')||!/^\d+$/.test(String(v).trim()))throw new RangeError(key);const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(key);return n};
const up=n=>Math.ceil(n-1e-9);
export function exampleCarport(){return {schema:'hanitools-studio-carport',version:1,name:'Beispiel-Carport / Example carport',spanMm:3200,lengthMm:6000,kind:'mono',pitchDeg:5,eaveMm:300,vergeMm:300,rafterGridMm:700,rafterWidthMm:80,rafterDepthMm:180,battenGridMm:350,battenWidthMm:50,battenDepthMm:30,postClearMm:2300,postPairs:3,postSizeMm:140,beamWidthMm:120,beamDepthMm:240}}
export function normalizeCarport(v){
 if(!v||v.schema!=='hanitools-studio-carport'||v.version!==1)throw new RangeError('project');
 const roof=normalizeStudioRoof({...v,schema:'hanitools-studio-roof',version:1});
 const p={...roof,schema:'hanitools-studio-carport',postClearMm:int(v.postClearMm,500,10000,'low post height'),postPairs:int(v.postPairs,2,20,'post pairs'),postSizeMm:int(v.postSizeMm,20,500,'post size'),beamWidthMm:int(v.beamWidthMm,20,500,'beam width'),beamDepthMm:int(v.beamDepthMm,20,1000,'beam depth')};
 if(p.lengthMm/(p.postPairs-1)<p.postSizeMm||p.spanMm<p.postSizeMm)throw new RangeError('post axes overlap');
 return p;
}
export function carportRoof(v){const p=normalizeCarport(v);return normalizeStudioRoof({...p,schema:'hanitools-studio-roof',version:1})}
export function calculateCarport(v){
 const p=normalizeCarport(v),roof=calculateStudioRoof(carportRoof(p)),rise= p.kind==='mono'?roof.riseMm:0;
 const low=p.postClearMm,high=low+rise; if(low+p.beamDepthMm-p.eaveMm*Math.tan(p.pitchDeg*Math.PI/180)<=0)throw new RangeError('roof eave below ground'); const spacing=p.lengthMm/(p.postPairs-1),positions=Array.from({length:p.postPairs},(_,j)=>p.lengthMm*j/(p.postPairs-1));
 const rows=[];
 const add=(type,qty,lengthMm,widthMm,depthMm)=>rows.push({type,quantity:qty,lengthMm,widthMm,depthMm,netMm:qty*lengthMm,volumeM3:qty*lengthMm*widthMm*depthMm/1e9});
 if(p.kind==='gable')add('post',2*p.postPairs,low,p.postSizeMm,p.postSizeMm);
 else {add('postLow',p.postPairs,low,p.postSizeMm,p.postSizeMm);add('postHigh',p.postPairs,high,p.postSizeMm,p.postSizeMm)}
 add('beam',2,p.lengthMm,p.beamWidthMm,p.beamDepthMm);
 add('rafter',roof.rafterCount,roof.slopeMm,p.rafterWidthMm,p.rafterDepthMm);
 add('batten',roof.battenCount,roof.roofLengthMm,p.battenWidthMm,p.battenDepthMm);
 return {project:p,roof,rows,postCount:2*p.postPairs,postSpacingMm:spacing,postPositions:positions,lowPostMm:low,highPostMm:high,lowRoofAxisMm:low+p.beamDepthMm,highRoofAxisMm:high+p.beamDepthMm,upperWallRoofAxisMm:low+p.beamDepthMm+roof.riseMm,roofMaxAxisMm:low+p.beamDepthMm+roof.riseMm+(p.kind==='mono'?p.eaveMm*Math.tan(p.pitchDeg*Math.PI/180):0),netTimberMm:rows.reduce((s,r)=>s+r.netMm,0),volumeM3:rows.reduce((s,r)=>s+r.volumeM3,0),footprintM2:p.spanMm*p.lengthMm/1e6};
}
export function readCarport(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('file size');return normalizeCarport(JSON.parse(raw))}
const labels={post:['Pfosten','Posts'],postLow:['Pfosten niedrige Seite','Low-side posts'],postHigh:['Pfosten hohe Seite','High-side posts'],beam:['Längsträger-Achse','Longitudinal beam axis'],rafter:['Sparren-Achse','Rafter axis'],batten:['Lattenreihe','Batten row']};
export function carportPartLabel(type,lang='de'){return labels[type]?.[lang==='en'?1:0]??type}
export function carportCutProposal(v,which,lang='de'){
 const r=calculateCarport(v);
 if(which==='rafter')return roofCutProposal(carportRoof(v),'rafters',lang);
 if(!['post','beam'].includes(which))throw new RangeError('group');
 const rows=r.rows.filter(x=>which==='post'?x.type.startsWith('post'):x.type==='beam'),longest=Math.max(...rows.map(x=>up(x.lengthMm))),count=rows.reduce((s,x)=>s+x.quantity,0);
 if(count>200||longest>49980)throw new RangeError('cut limits');
 return {schema:'hanitools-timber-cut',version:1,stockMm:Math.max(3000,Math.min(50000,Math.ceil((longest+20)/500)*500)),kerfMm:3,trimMm:5,pieces:rows.map(x=>({name:carportPartLabel(x.type,lang),lengthMm:String(up(x.lengthMm)),quantity:x.quantity}))};
}
const esc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function carportDrawing(v,{lang='de',mode='spatial',cover=false}={}){
 const r=calculateCarport(v),p=r.project,t=Math.tan(p.pitchDeg*Math.PI/180),xs=p.kind==='gable'?[-p.eaveMm,p.spanMm/2,p.spanMm+p.eaveMm]:[-p.eaveMm,p.spanMm+p.eaveMm],ya=-p.vergeMm,yb=p.lengthMm+p.vergeMm;
 const z=x=>r.lowRoofAxisMm+(p.kind==='gable'?Math.min(x,p.spanMm-x):x)*t;
 const project=(x,y,z)=>mode==='plan'?[x,y]:mode==='section'?[x,-z]:[x-y*.78,x*.47+y*.47-z*.8];
 const points=[...xs.flatMap(x=>[project(x,ya,z(x)),project(x,yb,z(x))]),...([0,p.spanMm].flatMap(x=>[project(x,0,0),project(x,p.lengthMm,0)]))];
 const xMin=Math.min(...points.map(a=>a[0])),xMax=Math.max(...points.map(a=>a[0])),yMin=Math.min(...points.map(a=>a[1])),yMax=Math.max(...points.map(a=>a[1]));
 const scale=Math.min(780/Math.max(1,xMax-xMin),365/Math.max(1,yMax-yMin)),ox=(900-(xMax-xMin)*scale)/2-xMin*scale,oy=55-yMin*scale;
 const q=(x,y,z=0)=>{const a=project(x,y,z);return [Math.round((a[0]*scale+ox)*100)/100,Math.round((a[1]*scale+oy)*100)/100]};
 const pointList=arr=>arr.map(a=>a.join(',')).join(' ');
 const line=(a,b,color,w=2)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round"/>';
 const txt=(x,y,t,size=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+size+'" fill="#18323e">'+esc(t)+'</text>';
 let s='<rect width="900" height="510" fill="#f6f9fa"/>';
 if(mode==='section'){s+=line(q(0,0,0),q(p.spanMm,0,0),'#9ab0b5',1.5)}
 else s+='<polygon points="'+pointList([q(0,0),q(p.spanMm,0),q(p.spanMm,p.lengthMm),q(0,p.lengthMm)])+'" fill="#e3e9e8" stroke="#9ab0b5" stroke-width="1.5"/>';
 const ys=mode==='section'?[0]:r.postPositions;
 for(const x of [0,p.spanMm]){const h=x===0?r.lowPostMm:r.highPostMm;for(const y of ys){if(mode==='plan'){const a=q(x,y);s+='<rect x="'+(a[0]-4)+'" y="'+(a[1]-4)+'" width="8" height="8" fill="#81512c"/>'}else s+=line(q(x,y,0),q(x,y,h),'#956338',5)}
 if(mode!=='section')s+=line(q(x,0,h+p.beamDepthMm/2),q(x,p.lengthMm,h+p.beamDepthMm/2),'#81512c',5);
 else s+=line(q(x,0,h),q(x,0,h+p.beamDepthMm),'#81512c',6)}
 if(cover&&mode!=='section')for(let f=0;f<xs.length-1;f++){let a=xs[f],b=xs[f+1];s+='<polygon points="'+pointList([q(a,ya,z(a)),q(b,ya,z(b)),q(b,yb,z(b)),q(a,yb,z(a))])+'" fill="#bed6d9" fill-opacity=".65" stroke="#48717c"/>'}
 const step=Math.max(1,Math.ceil(r.roof.rafterPositions/65)),rs=mode==='section'?[0]:Array.from({length:r.roof.rafterPositions},(_,j)=>j).filter(j=>j%step===0||j===r.roof.rafterPositions-1).map(j=>j*p.lengthMm/(r.roof.rafterPositions-1));
 for(const y of rs)for(let f=0;f<xs.length-1;f++)s+=line(q(xs[f],y,z(xs[f])),q(xs[f+1],y,z(xs[f+1])),'#ba8551',mode==='section'?4:2.2);
 if(mode!=='section'){const stepB=Math.max(1,Math.ceil(r.roof.battenRowsPerFace/45));for(let f=0;f<xs.length-1;f++)for(let j=0;j<r.roof.battenRowsPerFace;j++){if(j%stepB!==0&&j!==r.roof.battenRowsPerFace-1)continue;const x=xs[f]+(xs[f+1]-xs[f])*j/(r.roof.battenRowsPerFace-1);s+=line(q(x,ya,z(x)),q(x,yb,z(x)),'#a79e8a',.85)}
 if(step>1||stepB>1)s+=txt(450,452,lang==='en'?'Member lines simplified':'Bauteillinien vereinfacht',12)}
 if(mode==='section')s+=txt(450,452,(lang==='en'?'Post height low/high: ':'Pfostenhöhe niedrig/hoch: ')+(r.lowPostMm/1000).toFixed(3)+' / '+(r.highPostMm/1000).toFixed(3)+' m',13);
 s+=txt(450,28,p.spanMm+' × '+p.lengthMm+' mm · '+p.pitchDeg+'°',16)+txt(450,487,lang==='en'?'Schematic member axes – no structural design':'Schematische Bauteilachsen – kein statischer Nachweis');
 const label=lang==='en'?'Carport sketch':'Carport-Skizze';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510" role="img" aria-label="'+label+'"><title>'+esc(p.name)+'</title>'+s+'</svg>';
}
