// Original geometric timber-frame quantity model. Not a structural calculation.
// All dimensions are integral millimetres. Horizontal infill pieces are placeholders.
export const FRAME_STORAGE_KEY='hanitools-timber-frame:v1';
export const FRAME_CUT_TRANSFER_KEY='hanitools-timber-frame:cut-transfer-v1';
const num=(v,min,max,label)=>{if((typeof v!=='number'&&typeof v!=='string')||!/^\d+$/.test(String(v).trim()))throw new RangeError(label);const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(label);return n};
const title=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw new RangeError('name');return v.trim()};
export function normalizeFrame(input){
 if(!input||input.schema!=='hanitools-timber-frame'||input.version!==1||!Array.isArray(input.openings)||input.openings.length>20)throw new RangeError('format');
 const p={schema:input.schema,version:1,name:title(input.name,100),widthMm:num(input.widthMm,500,20000,'wall width'),heightMm:num(input.heightMm,500,10000,'wall height'),faceMm:num(input.faceMm,20,300,'face width'),depthMm:num(input.depthMm,20,500,'depth'),spacingMm:num(input.spacingMm,100,2000,'nominal grid'),openings:[]};
 const {widthMm:w,heightMm:h,faceMm:b,spacingMm:s}=p;
 if(w<=2*b||h<=2*b||s<b)throw new RangeError('frame geometry');
 p.openings=input.openings.map(o=>{
  if(!o||!['window','door'].includes(o.kind))throw new RangeError('opening type');
  const q={kind:o.kind,name:title(o.name,80),xMm:num(o.xMm,0,w,'opening x'),widthMm:num(o.widthMm,100,w,'opening width'),heightMm:num(o.heightMm,100,h,'opening height'),sillMm:num(o.sillMm,0,h,'opening sill')};
  if(q.kind==='door'&&q.sillMm!==0)throw new RangeError('door sill');
  if(q.kind==='window'&&q.sillMm<2*b)throw new RangeError('window sill clearance');
  if(q.xMm<2*b||q.xMm+q.widthMm>w-2*b||q.sillMm+q.heightMm>h-2*b)throw new RangeError('opening clearance');
  return q;
 }).sort((a,b)=>a.xMm-b.xMm);
 for(let i=1;i<p.openings.length;i++){const prev=p.openings[i-1],next=p.openings[i];if(next.xMm-b<prev.xMm+prev.widthMm+b)throw new RangeError('overlapping opening/jamb zones')}
 return p;
}
export function exampleFrame(){return {schema:'hanitools-timber-frame',version:1,name:'Beispielwand / Example wall',widthMm:5000,heightMm:2600,faceMm:60,depthMm:160,spacingMm:625,openings:[{kind:'window',name:'Fenster / Window',xMm:1400,widthMm:1000,heightMm:1100,sillMm:900},{kind:'door',name:'Tür / Door',xMm:3400,widthMm:900,heightMm:2100,sillMm:0}]}}
export function calculateFrame(input){
 const p=normalizeFrame(input),{widthMm:w,heightMm:h,faceMm:b,depthMm:d,spacingMm:s}=p,parts=[];
 const add=(type,x,y,width,height)=>{if(width<=0||height<=0)return;parts.push({type,x,y,width,height,lengthMm:type==='stud'||type==='jamb'||type==='shortStud'?height:width})};
 add('top',0,h-b,w,b);
 let start=0;for(const o of p.openings.filter(o=>o.kind==='door')){add('bottom',start,0,o.xMm-start,b);start=o.xMm+o.widthMm}add('bottom',start,0,w-start,b);
 add('stud',0,b,b,h-2*b);add('stud',w-b,b,b,h-2*b);
 for(const o of p.openings){
  const {xMm:x,widthMm:ow,heightMm:oh,sillMm:y}=o;
  add('jamb',x-b,b,b,h-2*b);add('jamb',x+ow,b,b,h-2*b);
  add('header',x,y+oh,ow,b);
  if(o.kind==='window')add('sill',x,y-b,ow,b);
 }
 // Grid measured from first stud centre; skip partial intersections with jambs.
 for(let x=s;x+b<=w-b;x+=s){
  const a=p.openings.find(o=>x<o.xMm+o.widthMm+b&&x+b>o.xMm-b);
  if(!a){add('stud',x,b,b,h-2*b);continue}
  if(x<a.xMm||x+b>a.xMm+a.widthMm)continue;
  if(a.kind==='window')add('shortStud',x,b,b,a.sillMm-2*b);
  add('shortStud',x,a.sillMm+a.heightMm+b,b,h-b-(a.sillMm+a.heightMm+b));
 }
 const grouped=new Map();for(const q of parts){const k=q.type+':'+q.lengthMm;const row=grouped.get(k)||{type:q.type,lengthMm:q.lengthMm,quantity:0};row.quantity++;grouped.set(k,row)}
 const rows=[...grouped.values()];
 const netMm=parts.reduce((v,q)=>v+q.lengthMm,0),grossMm2=w*h,openingMm2=p.openings.reduce((v,o)=>v+o.widthMm*o.heightMm,0),timberMm2=parts.reduce((v,q)=>v+q.width*q.height,0);
 // Model has no physical overlaps. All modeled pieces share the same section.
 return {project:p,parts,rows,partCount:parts.length,netMm,volumeM3:netMm*b*d/1e9,grossM2:grossMm2/1e6,openingM2:openingMm2/1e6,netFaceM2:(grossMm2-openingMm2)/1e6,cavityM2:(grossMm2-openingMm2-timberMm2)/1e6};
}
export function readFrame(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('size');return normalizeFrame(JSON.parse(raw))}
const escape=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function frameDrawing(input,lang='de',mode='2d'){
 const r=calculateFrame(input),{widthMm:w,heightMm:h,depthMm:d}=r.project,iso=mode==='iso';
 const W=900,H=510,offset=iso?d*.65:0,vertical=iso?d*.36:0,scale=Math.min(780/(w+offset),365/(h+vertical)),ox=(W-(w+offset)*scale)/2,oy=65+vertical*scale;
 const xy=(x,y,z=0)=>[Math.round((ox+(x+z*.65)*scale)*1000)/1000,Math.round((oy+(h-y-z*.36)*scale)*1000)/1000];
 const pts=p=>p.map(x=>x.join(',')).join(' ');
 const colors={top:'#b37c42',bottom:'#b37c42',stud:'#c89c65',jamb:'#b5834c',header:'#d0a465',sill:'#d0a465',shortStud:'#d8b88d'};
 const [x,y]=xy(0,h);let s='<rect width="900" height="510" fill="#f7fafb"/><rect x="'+x+'" y="'+y+'" width="'+w*scale+'" height="'+h*scale+'" fill="#edf3f4" stroke="#a0b0b6" stroke-dasharray="4 4"/>';
 for(const o of r.project.openings){const [a,b]=xy(o.xMm,o.sillMm+o.heightMm);s+='<rect x="'+a+'" y="'+b+'" width="'+o.widthMm*scale+'" height="'+o.heightMm*scale+'" fill="#d9edf3" stroke="#739ca8" stroke-dasharray="4 3"/><text x="'+(a+o.widthMm*scale/2)+'" y="'+(b+o.heightMm*scale/2)+'" text-anchor="middle" font-size="12" fill="#244750">'+escape(o.widthMm+' × '+o.heightMm)+'</text>'}
 for(const p of r.parts){const a=xy(p.x,p.y+p.height),b=xy(p.x+p.width,p.y+p.height),c=xy(p.x+p.width,p.y),e=xy(p.x,p.y);if(iso){const A=xy(p.x,p.y+p.height,d),B=xy(p.x+p.width,p.y+p.height,d),C=xy(p.x+p.width,p.y,d);s+='<polygon points="'+pts([a,A,B,b])+'" fill="#e1ba84" stroke="#775636" stroke-width=".7"/><polygon points="'+pts([b,B,C,c])+'" fill="#9d754d" stroke="#775636" stroke-width=".7"/>'}
 s+='<polygon points="'+pts([a,b,c,e])+'" fill="'+colors[p.type]+'" stroke="#775636" stroke-width=".7"><title>'+p.lengthMm+' mm</title></polygon>'}
 const tx=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" fill="#18323e">'+escape(t)+'</text>';
 s+=tx(450,30,w+' × '+h+' mm · '+r.project.faceMm+' × '+d+' mm')+tx(450,490,lang==='en'?'Schematic geometry – no structural design':'Geometrische Skizze – kein statischer Nachweis');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510" role="img" aria-label="'+(lang==='en'?'Timber-frame sketch':'Holzrahmen-Skizze')+'"><title>'+escape(r.project.name)+'</title>'+s+'</svg>';
}
export function frameCutProposal(input,lang='de'){
 const r=calculateFrame(input);if(r.partCount>200)throw new RangeError('cut limit');
 const longest=Math.max(...r.rows.map(x=>x.lengthMm));const stockMm=Math.max(3000,Math.ceil((longest+20)/500)*500);
 const names=lang==='en'?{top:'Top plate',bottom:'Bottom plate',stud:'Stud',jamb:'Jamb',shortStud:'Short stud',header:'Opening infill',sill:'Sill infill'}:{top:'Rähm',bottom:'Schwelle',stud:'Ständer',jamb:'Randständer',shortStud:'Kurzständer',header:'Oberer Riegel (Platzhalter)',sill:'Brüstungsriegel'};
 return {schema:'hanitools-timber-cut',version:1,stockMm,kerfMm:3,trimMm:5,pieces:r.rows.map(x=>({name:names[x.type],lengthMm:String(x.lengthMm),quantity:x.quantity}))};
}
