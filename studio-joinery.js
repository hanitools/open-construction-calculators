// Original schematic woodworking joint geometry. No tolerances, tooling,
// load-bearing, joinery suitability or production verification.
export const JOINERY_STORAGE_KEY='hanitools-studio-joinery:v1';
const int=(v,min,max,k)=>{if((typeof v!=='string'&&typeof v!=='number')||!/^\d+$/.test(String(v).trim()))throw new RangeError(k);const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(k);return n};
export function exampleJoinery(){return {schema:'hanitools-studio-joinery',version:1,name:'Beispiel / Example',kind:'lap',widthMm:100,thicknessMm:80,lengthAMm:450,lengthBMm:450,notchMm:40,profileLengthMm:40,profileWidthMm:40,profileHeightMm:40,wideMm:60}}
export function normalizeJoinery(v){
 if(!v||v.schema!=='hanitools-studio-joinery'||v.version!==1||!['lap','tenon','dovetail'].includes(v.kind)||typeof v.name!=='string'||!v.name.trim()||v.name.length>100)throw new RangeError('project');
 const p={schema:v.schema,version:1,kind:v.kind,name:v.name.trim(),widthMm:int(v.widthMm,10,1000,'width'),thicknessMm:int(v.thicknessMm,10,1000,'thickness'),lengthAMm:int(v.lengthAMm,20,5000,'length A'),lengthBMm:int(v.lengthBMm,20,5000,'length B'),notchMm:int(v.notchMm,1,999,'notch depth'),profileLengthMm:int(v.profileLengthMm,1,1000,'profile length'),profileWidthMm:int(v.profileWidthMm,1,999,'profile width'),profileHeightMm:int(v.profileHeightMm,1,999,'profile height'),wideMm:int(v.wideMm,1,999,'wide profile')};
 if(p.lengthBMm<=p.widthMm||p.lengthAMm<=p.widthMm)throw new RangeError('stock length must exceed width');
 if(p.kind==='lap'){if(p.notchMm>=p.thicknessMm)throw new RangeError('notch depth');}
 else {if(p.profileLengthMm>=p.widthMm||p.profileLengthMm>=p.lengthAMm||p.profileHeightMm>=p.thicknessMm||p.profileWidthMm>=p.widthMm)throw new RangeError('profile exceeds stock');
 if(p.kind==='dovetail'&&(p.wideMm<=p.profileWidthMm||p.wideMm>=p.widthMm))throw new RangeError('dovetail profile width')}
 return p;
}
export function calculateJoinery(v){
 const p=normalizeJoinery(v),rawA=p.widthMm*p.thicknessMm*p.lengthAMm,rawB=p.widthMm*p.thicknessMm*p.lengthBMm;
 let removedA,removedB,contactArea,angle=null,notchB=null;
 if(p.kind==='lap'){notchB=p.thicknessMm-p.notchMm;removedA=p.widthMm*p.widthMm*p.notchMm;removedB=p.widthMm*p.widthMm*notchB;contactArea=p.widthMm*p.widthMm}
 else {contactArea=p.profileHeightMm*(p.kind==='dovetail'?(p.profileWidthMm+p.wideMm)/2:p.profileWidthMm);removedB=contactArea*p.profileLengthMm;removedA=p.widthMm*p.thicknessMm*p.profileLengthMm-removedB;if(p.kind==='dovetail')angle=Math.atan((p.wideMm-p.profileWidthMm)/(2*p.profileHeightMm))*180/Math.PI}
 return {project:p,rawAMm3:rawA,rawBMm3:rawB,removedAMm3:removedA,removedBMm3:removedB,removedTotalMm3:removedA+removedB,remainingAMm3:rawA-removedA,remainingBMm3:rawB-removedB,remainingTotalMm3:rawA+rawB-removedA-removedB,profileAreaMm2:contactArea,notchBMm:notchB,flankAngleDeg:angle};
}
export function readJoinery(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>100000)throw new RangeError('file size');return normalizeJoinery(JSON.parse(raw))}
const esc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
// Faces of a prism extruded along x, using a polygon in the yz plane.
function prism(x0,x1,profile,part){
 if(x1<=x0)return [];
 const a=profile.map(([y,z])=>[x0,y,z]),b=profile.map(([y,z])=>[x1,y,z]);return [{pts:a,part,tone:1},{pts:b,part,tone:1},...a.map((q,i)=>({pts:[q,a[(i+1)%a.length],b[(i+1)%a.length],b[i]],part,tone:i%2===0?0:2}))];
}
const rect=(y0,y1,z0,z1)=>[[y0,z0],[y1,z0],[y1,z1],[y0,z1]];
const box=(x0,x1,y0,y1,z0,z1,part)=>prism(x0,x1,rect(y0,y1,z0,z1),part);
export function joineryFaces(v,exploded=false){
 const p=normalizeJoinery(v),w=p.widthMm,h=p.thicknessMm,a=p.lengthAMm,b=p.lengthBMm,hw=w/2;
 let A=[],B=[];
 if(p.kind==='lap'){
  const n=p.notchMm;
  A=[...box(-a/2,-hw,-hw,hw,0,h,'a'),...box(-hw,hw,-hw,hw,0,h-n,'a'),...box(hw,a/2,-hw,hw,0,h,'a')];
  B=[...box(-hw,hw,-b/2,-hw,0,h,'b'),...box(-hw,hw,-hw,hw,h-n,h,'b'),...box(-hw,hw,hw,b/2,0,h,'b')];
  if(exploded)B=B.map(f=>({...f,pts:f.pts.map(([x,y,z])=>[x,y,z+h+w*.6])}));
 }else{
  const d=p.profileLengthMm,z0=(h-p.profileHeightMm)/2,z1=z0+p.profileHeightMm,lo=p.profileWidthMm/2,hi=(p.kind==='dovetail'?p.wideMm:p.profileWidthMm)/2,profile=[[-lo,z0],[lo,z0],[hi,z1],[-hi,z1]];
  A=[...box(-a+d,0,-hw,hw,0,h,'a'),...prism(0,d,profile,'a')];
  B=[...box(d,w,-b/2,b/2,0,h,'b'),...box(0,d,-b/2,b/2,0,z0,'b'),...box(0,d,-b/2,b/2,z1,h,'b'),
  ...prism(0,d,[[-b/2,z0],[-lo,z0],[-hi,z1],[-b/2,z1]],'b'),...prism(0,d,[[lo,z0],[b/2,z0],[b/2,z1],[hi,z1]],'b')];
  if(exploded)A=A.map(f=>({...f,pts:f.pts.map(([x,y,z])=>[x-d-w*.8,y,z])}));
 }
 return [...A,...B];
}
export function joineryDrawing(v,{lang='de',mode='exploded'}={}){
 const p=normalizeJoinery(v),result=calculateJoinery(p);
 const text=(x,y,t,size=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+size+'" fill="#18323e">'+esc(t)+'</text>';
 let s='<rect width="900" height="510" fill="#f6f9fa"/>';
 if(mode==='profile'){
  // A dimensioned schematic of complementary cut profile. Cross-section only.
  const w=p.widthMm,h=p.thicknessMm,k=Math.min(340/w,250/h),ox=115,oy=125;
  const rectSvg=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="#765638" stroke-width="1.4"/>';
  if(p.kind==='lap'){
   const a=h-p.notchMm;s+=rectSvg(ox,oy,w*k,p.notchMm*k,'#f1dfc1')+rectSvg(ox,oy+p.notchMm*k,w*k,a*k,'#d29a59');const bx=520;s+=rectSvg(bx,oy,w*k,p.notchMm*k,'#89b7af')+rectSvg(bx,oy+p.notchMm*k,w*k,a*k,'#e0efed');
   s+=text(ox+w*k/2,105,lang==='en'?'A remaining below':'A Rest unten')+text(bx+w*k/2,105,lang==='en'?'B remaining above':'B Rest oben')+text(450,430,(lang==='en'?'Notch A / B: ':'Ausnehmung A / B: ')+p.notchMm+' / '+result.notchBMm+' mm');
  }else{
   const base=p.profileWidthMm,wide=p.kind==='dovetail'?p.wideMm:base,z0=(h-p.profileHeightMm)/2,z1=z0+p.profileHeightMm,cross=(cx)=>[[cx-base*k/2,oy+(h-z0)*k],[cx+base*k/2,oy+(h-z0)*k],[cx+wide*k/2,oy+(h-z1)*k],[cx-wide*k/2,oy+(h-z1)*k]].map(q=>q.join(',')).join(' ');
   s+=rectSvg(ox,oy,w*k,h*k,'#f1dfc1')+'<polygon points="'+cross(ox+w*k/2)+'" fill="#c88e4e" stroke="#765638"/>';
   const bx=520;s+=rectSvg(bx,oy,w*k,h*k,'#89b7af')+'<polygon points="'+cross(bx+w*k/2)+'" fill="#f6f9fa" stroke="#365f5a" stroke-dasharray="3 2"/>';
   s+=text(ox+w*k/2,105,lang==='en'?'End profile A':'Zapfenprofil A')+text(bx+w*k/2,105,lang==='en'?'Matching pocket B':'Gegenprofil B')+text(450,430,(lang==='en'?'Profile length: ':'Profillänge: ')+p.profileLengthMm+' mm · '+base+' / '+wide+' × '+p.profileHeightMm+' mm');
  }
 }else{
  const faces=joineryFaces(p,mode==='exploded'),project=([x,y,z])=>[x+y*.75,(-x+y)*.42-z],pts=faces.flatMap(f=>f.pts.map(project)),minX=Math.min(...pts.map(q=>q[0])),maxX=Math.max(...pts.map(q=>q[0])),minY=Math.min(...pts.map(q=>q[1])),maxY=Math.max(...pts.map(q=>q[1])),scale=Math.min(790/Math.max(1,maxX-minX),365/Math.max(1,maxY-minY)),ox=(900-(maxX-minX)*scale)/2-minX*scale,oy=55-minY*scale;
  const palette={a:['#d7ad7a','#b98652','#edcc9d'],b:['#91c0b9','#649b91','#b5d9d3']};
  faces.sort((a,b)=>{const depth=f=>f.pts.reduce((sum,[x,y,z])=>sum-x*.75+y+z*.735,0)/f.pts.length;return depth(a)-depth(b)});
  for(const f of faces){const pts=f.pts.map(q=>{const [x,y]=project(q);return (Math.round((x*scale+ox)*100)/100)+','+(Math.round((y*scale+oy)*100)/100)}).join(' ');s+='<polygon points="'+pts+'" fill="'+palette[f.part][f.tone]+'" stroke="#587171" stroke-width=".8"/>'}
  // For the exploded view, draw the pocket entrance as an explicit face with a hole.
  // This avoids showing artificial seams from the component-prism decomposition.
  if(mode==='exploded'&&p.kind!=='lap'){
   const z0=(p.thicknessMm-p.profileHeightMm)/2,z1=z0+p.profileHeightMm,lo=p.profileWidthMm/2,hi=(p.kind==='dovetail'?p.wideMm:p.profileWidthMm)/2;
   const path=pts=>pts.map((q,i)=>{const [x,y]=project(q);return (i?'L':'M')+(x*scale+ox)+' '+(y*scale+oy)}).join(' ')+' Z';
   const exterior=path([[0,-p.lengthBMm/2,0],[0,p.lengthBMm/2,0],[0,p.lengthBMm/2,p.thicknessMm],[0,-p.lengthBMm/2,p.thicknessMm]]);
   const hole=path([[0,-lo,z0],[0,lo,z0],[0,hi,z1],[0,-hi,z1]]);
   s+='<path d="'+hole+'" fill="#416b64" stroke="#476b65"/><path d="'+exterior+' '+hole+'" fill-rule="evenodd" fill="#91c0b9" stroke="#587171" stroke-width=".8"/>';
  }
  s+=text(450,445,lang==='en'?'Brown A · Green B':'Braun A · Grün B');
 }
 s+=text(450,26,p.widthMm+' × '+p.thicknessMm+' mm · A '+p.lengthAMm+' / B '+p.lengthBMm+' mm',16)+text(450,487,lang==='en'?'Illustrative geometry – no fabrication or structural verification':'Schematische Geometrie – keine Fertigungs- oder Tragfähigkeitsprüfung');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510" role="img" aria-label="'+(lang==='en'?'Joint illustration':'Holzverbindungs-Skizze')+'"><title>'+esc(p.name)+'</title>'+s+'</svg>';
}
