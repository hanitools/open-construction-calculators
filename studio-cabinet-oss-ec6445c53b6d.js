// Rectangular cabinet geometry and net panel/edge quantities. No hardware,
// fastening, material-strength, stability or CNC fabrication verification.
export const CABINET_STORAGE_KEY='hanitools-studio-cabinet:v1';
const int=(v,min,max,key)=>{if((typeof v!=='number'&&typeof v!=='string')||!/^\d+$/.test(String(v).trim()))throw new RangeError(key);const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(key);return n};
const name=(v,k,max=80)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw new RangeError(k);return v.trim()};
const round6=v=>Math.round(v*1e6)/1e6;
export function exampleCabinet(){return {schema:'hanitools-studio-cabinet',version:1,name:'Beispielschrank / Example cabinet',widthMm:1000,heightMm:2000,depthMm:500,panelMm:18,bays:2,shelves:3,shelfSetbackMm:20,backMm:6,doorCount:2,doorMm:18,gapMm:2,panelMaterial:'Korpusplatte',backMaterial:'Rückwandplatte',doorMaterial:'Frontplatte'}}
export function normalizeCabinet(v){
 if(!v||v.schema!=='hanitools-studio-cabinet'||v.version!==1)throw new RangeError('project');
 const p={schema:v.schema,version:1,name:name(v.name,'project name',100),widthMm:int(v.widthMm,200,6000,'width'),heightMm:int(v.heightMm,200,4000,'height'),depthMm:int(v.depthMm,100,1500,'depth'),panelMm:int(v.panelMm,6,60,'panel thickness'),bays:int(v.bays,1,6,'bays'),shelves:int(v.shelves,0,15,'shelves per bay'),shelfSetbackMm:int(v.shelfSetbackMm,0,1400,'shelf setback'),backMm:int(v.backMm,0,40,'back thickness'),doorCount:int(v.doorCount,0,6,'doors'),doorMm:int(v.doorMm,6,60,'door thickness'),gapMm:int(v.gapMm,0,20,'door gap'),panelMaterial:name(v.panelMaterial,'panel material'),backMaterial:name(v.backMaterial,'back material'),doorMaterial:name(v.doorMaterial,'door material')};
 const {widthMm:w,heightMm:h,depthMm:d,panelMm:t,bays:b,shelves:s,doorCount:c,gapMm:g}=p;
 if(w-(b+1)*t<b*50||h-(s+2)*t<(s+1)*30||d-p.shelfSetbackMm<50)throw new RangeError('internal clear dimensions');
 if(c&&(w-(c+1)*g<c*50||h-2*g<50))throw new RangeError('door clear dimensions');
 return p;
}
export function calculateCabinet(v){
 const p=normalizeCabinet(v),{widthMm:w,heightMm:h,depthMm:d,panelMm:t,bays:b,shelves:s,shelfSetbackMm:setback,backMm:back,doorCount:c,doorMm:door,gapMm:g}=p,parts=[];
 // Rectangular panel dimensions correspond to raw board sizes; edge banding
 // allowance, grooves and joinery deductions are excluded.
 const add=(kind,material,thicknessMm,lengthMm,widthMm,edgeMm,box)=>parts.push({kind,material,thicknessMm,lengthMm,widthMm,edgeMm,box});
 const ca=p.panelMaterial,innerH=h-2*t,internalW=w-(b+1)*t,base=Math.floor(internalW/b),rem=internalW%b,bayWidths=Array.from({length:b},(_,i)=>base+(i<rem?1:0));
 add('side',ca,t,h,d,h,[0,0,0,t,d,h]);add('side',ca,t,h,d,h,[w-t,0,0,t,d,h]);
 add('bottom',ca,t,w-2*t,d,w-2*t,[t,0,0,w-2*t,d,t]);add('top',ca,t,w-2*t,d,w-2*t,[t,0,h-t,w-2*t,d,t]);
 let x=t;const clearHeight=(innerH-s*t)/(s+1);
 for(let i=0;i<b;i++){const bw=bayWidths[i];for(let j=0;j<s;j++){const z=t+clearHeight*(j+1)+j*t;add('shelf',ca,t,bw,d-setback,bw,[x,setback,z,bw,d-setback,t])}x+=bw;if(i<b-1){add('divider',ca,t,innerH,d,innerH,[x,0,t,t,d,innerH]);x+=t}}
 if(back)add('back',p.backMaterial,back,h,w,0,[0,d,0,w,back,h]);
 const doorWidths=c?Array.from({length:c},(_,i)=>Math.floor((w-(c+1)*g)/c)+(i<(w-(c+1)*g)%c?1:0)):[];
 if(c){const dh=h-2*g;let dx=g;for(const dw of doorWidths){add('door',p.doorMaterial,door,dh,dw,2*(dh+dw),[dx,-door,g,dw,door,dh]);dx+=dw+g}}
 const groups=new Map(),materials=new Map();
 for(const q of parts){const key=JSON.stringify([q.kind,q.material,q.thicknessMm,q.lengthMm,q.widthMm,q.edgeMm]);const row=groups.get(key)||{kind:q.kind,material:q.material,thicknessMm:q.thicknessMm,lengthMm:q.lengthMm,widthMm:q.widthMm,edgeMm:q.edgeMm,quantity:0};row.quantity++;groups.set(key,row);
 const mk=JSON.stringify([q.material,q.thicknessMm]),mr=materials.get(mk)||{material:q.material,thicknessMm:q.thicknessMm,areaMm2:0,parts:0};mr.areaMm2+=q.lengthMm*q.widthMm;mr.parts++;materials.set(mk,mr)}
 const rows=[...groups.values()],materialRows=[...materials.values()].map(m=>({...m,areaM2:round6(m.areaMm2/1e6),volumeM3:round6(m.areaMm2*m.thicknessMm/1e9)}));
 return {project:p,parts,rows,materialRows,bayWidths,clearHeightMm:clearHeight,partCount:parts.length,totalAreaM2:round6(parts.reduce((a,x)=>a+x.lengthMm*x.widthMm,0)/1e6),volumeM3:round6(parts.reduce((a,x)=>a+x.lengthMm*x.widthMm*x.thicknessMm,0)/1e9),edgeM:round6(parts.reduce((a,x)=>a+x.edgeMm,0)/1000),externalDepthMm:d+back+(c?door:0),doorWidths};
}
export function readCabinet(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('file size');return normalizeCabinet(JSON.parse(raw))}
const names={side:['Seitenwand','Side'],bottom:['Boden','Bottom'],top:['Deckel','Top'],divider:['Mittelwand','Divider'],shelf:['Fachboden','Shelf'],back:['Rückwand','Back'],door:['Tür','Door']};
export function cabinetPartLabel(kind,lang='de'){return names[kind]?.[lang==='en'?1:0]??kind}
// Exchange format for the future sheet optimizer. Material and thickness are mandatory grouping keys.
export function cabinetPanelList(v,lang='de'){const r=calculateCabinet(v);return {schema:'hanitools-sheet-parts',version:1,name:r.project.name,parts:r.rows.map(q=>({name:cabinetPartLabel(q.kind,lang),material:q.material,thicknessMm:q.thicknessMm,lengthMm:q.lengthMm,widthMm:q.widthMm,quantity:q.quantity,edgeMm:q.edgeMm,grain:'length'}))}}
const esc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function cabinetDrawing(v,{lang='de',mode='spatial',doors=false}={}){
 const r=calculateCabinet(v),p=r.project,project=mode==='front'?(x,y,z)=>[x,-z]:(x,y,z)=>[x+y*.55,-y*.3-z];
 const bounds=[0,p.widthMm].flatMap(x=>[-(p.doorCount?p.doorMm:0),p.depthMm+p.backMm].flatMap(y=>[0,p.heightMm].map(z=>project(x,y,z))));
 const minX=Math.min(...bounds.map(q=>q[0])),maxX=Math.max(...bounds.map(q=>q[0])),minY=Math.min(...bounds.map(q=>q[1])),maxY=Math.max(...bounds.map(q=>q[1]));
 const scale=Math.min(760/Math.max(maxX-minX,1),390/Math.max(maxY-minY,1)),ox=(900-(maxX-minX)*scale)/2-minX*scale,oy=55-minY*scale;
 const pt=(x,y,z)=>{const [a,b]=project(x,y,z);return [Math.round((a*scale+ox)*100)/100,Math.round((b*scale+oy)*100)/100]};
 const poly=(pts,color)=>'<polygon points="'+pts.map(q=>q.join(',')).join(' ')+'" fill="'+color+'" stroke="#7c6651" stroke-width="1"/>';
 const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" fill="#18323e">'+esc(t)+'</text>';
 let svg='<rect width="900" height="510" fill="#f6f9fa"/>';
 for(const part of [...r.parts].sort((a,b)=>{const order=q=>q.kind==='side'?(q.box[0]===0?1:5):({back:0,bottom:2,divider:3,shelf:4,top:6,door:7}[q.kind]);return order(a)-order(b)})){
  if(part.kind==='door'&&!doors)continue;
  const [x,y,z,w,d,h]=part.box;
  const a=pt(x,y,z),b=pt(x+w,y,z),c=pt(x+w,y,z+h),e=pt(x,y,z+h),B=pt(x+w,y+d,z),C=pt(x+w,y+d,z+h),E=pt(x,y+d,z+h);
  const color=part.kind==='door'?'#e0c59e':part.kind==='back'?'#ded7c8':'#d1ab7d';
  svg+='<g><title>'+esc(cabinetPartLabel(part.kind,lang)+' '+part.lengthMm+' × '+part.widthMm+' × '+part.thicknessMm+' mm')+'</title>';
  if(mode!=='front')svg+=poly([b,B,C,c],'#ae865c')+poly([e,c,C,E],'#e7ccab');
  svg+=poly([a,b,c,e],color)+'</g>';
 }
 svg+=text(450,27,p.widthMm+' × '+p.heightMm+' × '+r.externalDepthMm+' mm')+text(450,485,lang==='en'?'Schematic panels – dimensions exclude machining and fittings':'Plattenskizze – ohne Bearbeitungs- und Beschlagmaße');
 const label=lang==='en'?'Cabinet sketch':'Schrank-Skizze';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510" role="img" aria-label="'+label+'"><title>'+esc(p.name)+'</title>'+svg+'</svg>';
}
