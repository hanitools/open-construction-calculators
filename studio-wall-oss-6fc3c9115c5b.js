// Original arithmetic wall assembly quantity model. Two independent 1D paths;
// not an ISO 6946 calculation or moisture/fire/acoustic/compliance assessment.
import {calculateAssembly,assemblyProject} from './thermal-layers-oss-6f76d13ec1ed.js';
export const WALL_STORAGE_KEY='hanitools-studio-wall:v1';
export const WALL_FRAME_TRANSFER_KEY='hanitools-studio-wall:frame-transfer-v1';
export const WALL_THERMAL_TRANSFER_KEY='hanitools-studio-wall:thermal-transfer-v1';
const MAX=20;
function n(v,min,max,key){if((typeof v!=='number'&&typeof v!=='string')||!/^\d+(?:[.,]\d{1,6})?$/.test(String(v).trim()))throw new RangeError(key);const x=Number(String(v).trim().replace(',','.'));if(!Number.isFinite(x)||x<min||x>max)throw new RangeError(key);return x}
function name(v,max=80){if(typeof v!=='string'||!v.trim()||v.length>max)throw new RangeError('name');return v.trim()}
const round6=x=>Math.round(x*1e6)/1e6;
export function exampleWall(){return {schema:'hanitools-studio-wall',version:1,name:'Beispielwand / Example wall',widthM:5,heightM:2.6,openingM2:2.99,rsi:.13,rse:.04,timberPercent:15,layers:[{kind:'solid',name:'Gipskarton',thicknessMm:12.5,lambda:.25},{kind:'solid',name:'OSB',thicknessMm:15,lambda:.13},{kind:'framed',name:'Dämmung',thicknessMm:160,lambda:.035,timberLambda:.13},{kind:'solid',name:'Holzfaserplatte',thicknessMm:40,lambda:.045},{kind:'solid',name:'Außenputz',thicknessMm:8,lambda:.7}]}}
export function normalizeWall(v){
 if(!v||v.schema!=='hanitools-studio-wall'||v.version!==1||!Array.isArray(v.layers)||v.layers.length<1||v.layers.length>MAX)throw new RangeError('project');
 const p={schema:v.schema,version:1,name:name(v.name,100),widthM:n(v.widthM,.1,100,'width'),heightM:n(v.heightM,.1,50,'height'),openingM2:n(v.openingM2,0,5000,'opening'),rsi:n(v.rsi,0,10,'rsi'),rse:n(v.rse,0,10,'rse'),timberPercent:n(v.timberPercent,0,100,'timber area share'),layers:v.layers.map(l=>{if(!l||!['solid','framed'].includes(l.kind))throw new RangeError('layer type');const row={kind:l.kind,name:name(l.name),thicknessMm:n(l.thicknessMm,.1,10000,'thickness'),lambda:n(l.lambda,.00001,1000,'lambda')};if(l.kind==='framed')row.timberLambda=n(l.timberLambda,.00001,1000,'timber lambda');return row})};
 if(p.openingM2>=p.widthM*p.heightM)throw new RangeError('opening area must be smaller than gross area');
 if(p.layers.filter(l=>l.kind==='framed').length>1)throw new RangeError('one framed layer maximum');
 return p;
}
export function wallPaths(v,lang='de'){
 const p=normalizeWall(v),framed=p.layers.some(l=>l.kind==='framed'),build=wood=>({name:framed?(wood?(lang==='en'?'Timber path':'Holzpfad'):(lang==='en'?'Insulation path':'Dämmpfad')):(lang==='en'?'Homogeneous assembly':'Homogener Aufbau'),rsi:p.rsi,rse:p.rse,layers:p.layers.map(l=>({name:wood&&l.kind==='framed'?(lang==='en'?'Timber section':'Holzanteil'):l.name,thicknessMm:l.thicknessMm,lambda:wood&&l.kind==='framed'?l.timberLambda:l.lambda}))});
 return {a:build(false),b:build(true)};
}
export function calculateWall(v){
 const p=normalizeWall(v),gross=p.widthM*p.heightM,net=gross-p.openingM2,framed=p.layers.some(l=>l.kind==='framed'),fraction=framed?p.timberPercent/100:0,paths=wallPaths(p),a=calculateAssembly(paths.a),b=calculateAssembly(paths.b),rows=[];
 for(const l of p.layers){const add=(kind,label,area)=>{if(area<=0)return;rows.push({kind,name:label,thicknessMm:l.thicknessMm,areaM2:round6(area),volumeM3:round6(area*l.thicknessMm/1000)})};if(l.kind==='solid')add('solid',l.name,net);else{add('insulation',l.name,net*(1-fraction));add('timber','Holzanteil',net*fraction)}}
 return {project:p,framed,grossM2:round6(gross),netM2:round6(net),thicknessMm:a.thicknessMm,insulationU:a.uValue,timberU:b.uValue,approxU:(1-fraction)*a.uValue+fraction*b.uValue,timberAreaM2:round6(net*fraction),insulationAreaM2:framed?round6(net*(1-fraction)):0,rows};
}
export function readWall(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('size');return normalizeWall(JSON.parse(raw))}
export function frameWallProposal(frameResult){
 if(!frameResult||!frameResult.project||!Number.isFinite(frameResult.netFaceM2)||frameResult.netFaceM2<=0||!Number.isFinite(frameResult.cavityM2)||frameResult.cavityM2<0||frameResult.cavityM2>frameResult.netFaceM2)throw new RangeError('frame result');
 const f=frameResult.project,p=exampleWall();
 p.name=f.name;p.widthM=f.widthMm/1000;p.heightM=f.heightMm/1000;p.openingM2=frameResult.openingM2;p.timberPercent=round6((frameResult.netFaceM2-frameResult.cavityM2)/frameResult.netFaceM2*100);p.layers.find(x=>x.kind==='framed').thicknessMm=f.depthMm;
 return normalizeWall(p);
}
export function wallThermalProposal(v,lang='de'){return assemblyProject(wallPaths(v,lang))}
const esc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const colors=['#b8c6cf','#c49c71','#b3cfb4','#e5d4a8','#aabac4','#d9a6a0'];
export function wallDrawing(v,lang='de'){
 const r=calculateWall(v),p=r.project,W=900,H=430,total=r.thicknessMm,scale=750/total;let x=75,s='<rect width="900" height="430" fill="#f6f9fa"/>';
 const tx=(x,y,t,size=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+size+'" fill="#18323e">'+esc(t)+'</text>';
 p.layers.forEach((l,i)=>{const w=l.thicknessMm*scale,col=colors[i%colors.length];s+='<rect x="'+x+'" y="75" width="'+w+'" height="245" fill="'+col+'" stroke="#637c86" stroke-width="1"><title>'+esc(l.name+' '+l.thicknessMm+' mm')+'</title></rect>';if(l.kind==='framed'&&p.timberPercent>0){s+='<rect x="'+x+'" y="75" width="'+w+'" height="'+245*p.timberPercent/100+'" fill="#b58250" stroke="#795b3b" stroke-width="1"><title>'+esc((lang==='en'?'Timber share ':'Holzanteil ')+p.timberPercent+' %')+'</title></rect>'}if(w>72)s+=tx(x+w/2,346,l.thicknessMm+' mm',12);if(w>85)s+=tx(x+w/2,200,l.name.length>14?l.name.slice(0,12)+'…':l.name,13);x+=w});
 s+=tx(75,55,lang==='en'?'Inside':'Innen')+tx(825,55,lang==='en'?'Outside':'Außen')+tx(450,28,(lang==='en'?'Total thickness: ':'Gesamtdicke: ')+total+' mm',16)+tx(450,395,lang==='en'?'Layer diagram at common thickness scale; wood share shown schematically':'Schichtbild mit gemeinsamer Dickenskala; Holzanteil schematisch');
 const label=lang==='en'?'Wall assembly diagram':'Wandaufbau-Schichtbild';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 430" role="img" aria-label="'+label+'"><title>'+esc(p.name)+'</title>'+s+'</svg>';
}
