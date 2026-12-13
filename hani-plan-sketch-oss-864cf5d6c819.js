// Original dependency-free schematic geometry, sharing the public Hani Plan room model.
import {normalizePlan,calculateAreas,examplePlan,MAX_ROOMS} from './hani-plan-model-oss-626df222a63c.js';
export const SKETCH_STORAGE_KEY='hanitools-hani-plan:sketch-v1';
export const SKETCH_TRANSFER_KEY='hanitools-hani-plan:sketch-transfer-v1';
const round=n=>Math.round(n*1e6)/1e6;
const fixed=n=>round(n).toString();
const eps=1e-6;
const edge=(axis,c,a,b)=>({axis,c:round(c),a:round(a),b:round(b)});
export function sketchGeometry(value){
 const plan=normalizePlan(value),rooms=plan.raeume,overlaps=[],groups=new Map();
 for(let i=0;i<rooms.length;i++){
  const r=rooms[i],x=r.x,y=r.y,X=x+r.breite,Y=y+r.tiefe;
  for(let j=i+1;j<rooms.length;j++){
   const s=rooms[j],w=Math.min(X,s.x+s.breite)-Math.max(x,s.x),h=Math.min(Y,s.y+s.tiefe)-Math.max(y,s.y);
   if(w>eps&&h>eps)overlaps.push([r.id,s.id]);
  }
  for(const e of [edge('h',y,x,X),edge('h',Y,x,X),edge('v',x,y,Y),edge('v',X,y,Y)]){
   const key=e.axis+':'+e.c;if(!groups.has(key))groups.set(key,[]);groups.get(key).push([e.a,e.b]);
  }
 }
 let unique=0,shared=0;const segments=[];
 for(const [key,intervals] of groups){
  const [axis,c]=key.split(':'),cuts=[...new Set(intervals.flat())].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],mid=(a+b)/2,count=intervals.filter(([lo,hi])=>lo<mid&&hi>mid).length;if(!count)continue;unique+=b-a;if(count>1)shared+=b-a;segments.push({axis,c:Number(c),a,b,count});}
 }
 const areas=calculateAreas(plan);
 return {areas,overlaps,segments,uniqueEdgeLength:overlaps.length?null:round(unique),sharedEdgeLength:overlaps.length?null:round(shared),outerEdgeLength:overlaps.length?null:round(unique-shared),roomPerimeter:areas.perimeter};
}
export function addSketchRoom(value,id,name){
 const p=normalizePlan(value);if(p.raeume.length>=MAX_ROOMS)throw Error('room-limit');
 const right=Math.max(...p.raeume.map(r=>r.x+r.breite)),left=Math.min(...p.raeume.map(r=>r.x)),top=Math.min(...p.raeume.map(r=>r.y));
 const x=round(right)<=1000?round(right):round(left-3);if(x< -1000)throw Error('space');
 return normalizePlan({...p,raeume:[...p.raeume,{id,name,kategorie:'wohnflaeche',x,y:top,breite:3,tiefe:3,hoehe:2.5,wohnart:'included',hoehenmodus:'uniform',unter1:0,unter2:0,balkonProzent:25}]});
}
export function moveSketchRoom(value,id,x,y,step=.1){
 const p=normalizePlan(value);if(!Number.isFinite(step)||step<=0||!Number.isFinite(x)||!Number.isFinite(y))throw Error('position');
 if(!p.raeume.some(r=>r.id===id))throw Error('room');
 return normalizePlan({...p,raeume:p.raeume.map(r=>r.id===id?{...r,x:round(Math.round(x/step)*step),y:round(Math.round(y/step)*step)}:r)});
}
export function sketchExample(){const plan=examplePlan();return {...plan,raeume:plan.raeume.slice(0,2).map(r=>({...r,hoehenmodus:'uniform',unter1:0,unter2:0}))};}
const escape=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const pt=(x,y)=>[x,y];
const iso=(x,y,z=0)=>[(x-y)*Math.sqrt(3)/2,(x+y)/2-z];
export function sketchDrawing(value,{mode='2d',selected='',lang='de'}={}){
 const p=normalizePlan(value),g=sketchGeometry(p),isIso=mode==='iso',rooms=p.raeume;
 const corners=r=>[[r.x,r.y],[r.x+r.breite,r.y],[r.x+r.breite,r.y+r.tiefe],[r.x,r.y+r.tiefe]];
 const points=rooms.flatMap(r=>corners(r).flatMap(([x,y])=>isIso?[iso(x,y),iso(x,y,r.hoehe)]:[pt(x,y)]));
 const minX=Math.min(...points.map(x=>x[0])),maxX=Math.max(...points.map(x=>x[0])),minY=Math.min(...points.map(x=>x[1])),maxY=Math.max(...points.map(x=>x[1]));
 const W=900,H=550,scale=Math.min(800/Math.max(maxX-minX,.1),440/Math.max(maxY-minY,.1),125),ox=(W-(maxX-minX)*scale)/2-minX*scale,oy=(H-(maxY-minY)*scale)/2-minY*scale;
 const p2=(x,y,z=0)=>{const [a,b]=isIso?iso(x,y,z):pt(x,y);return [round(a*scale+ox),round(b*scale+oy)]};
 const poly=pts=>pts.map(q=>q.join(',')).join(' ');
 const line=(a,b,col='#294954',width=2)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+col+'" stroke-width="'+width+'"/>';
 const fmt=n=>new Intl.NumberFormat(lang==='en'?'en-GB':'de-DE',{maximumFractionDigits:2}).format(n);
 const overlaps=new Set(g.overlaps.flat());
 let content='<rect width="900" height="550" fill="#f6f9fa"/>';
 if(!isIso){const gridStep=scale>=12?scale:scale*Math.ceil(12/scale);const x0=((ox%gridStep)+gridStep)%gridStep,y0=((oy%gridStep)+gridStep)%gridStep;for(let x=x0;x<=W;x+=gridStep)content+=line([x,0],[x,H],'#dee8ea',1);for(let y=y0;y<=H;y+=gridStep)content+=line([0,y],[W,y],'#dee8ea',1);}
 for(const r of isIso?[...rooms].sort((a,b)=>(a.x+a.y)-(b.x+b.y)):rooms){
  const c=corners(r),floor=c.map(([x,y])=>p2(x,y)),top=c.map(([x,y])=>p2(x,y,r.hoehe)),fill=overlaps.has(r.id)?'#ffddd8':r.id===selected?'#b7e7df':'#e1ecef';
  content+='<g data-room="'+escape(r.id)+'"><title>'+escape(r.name)+' — '+fmt(r.breite)+' × '+fmt(r.tiefe)+' m</title><polygon points="'+poly(floor)+'" fill="'+fill+'" stroke="'+(r.id===selected?'#08766c':'#426674')+'" stroke-width="2.5"/>';
  if(isIso){for(let i=0;i<4;i++)content+=line(floor[i],top[i],'#547581',1.8)+line(top[i],top[(i+1)%4],'#547581',1.8);}
  const [cx,cy]=p2(r.x+r.breite/2,r.y+r.tiefe/2),size=Math.max(9,Math.min(17,r.breite*scale/10,r.tiefe*scale/3));
  content+='<text x="'+cx+'" y="'+cy+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+size+'" font-weight="600" fill="#18323e">'+escape(r.name.length>24?r.name.slice(0,22)+'…':r.name)+'</text><text x="'+cx+'" y="'+(cy+size+2)+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+Math.max(9,size-2)+'" fill="#294954">'+escape(fmt(r.breite)+' × '+fmt(r.tiefe)+' m · '+fmt(r.breite*r.tiefe)+' m²')+'</text></g>';
 }
 if(!isIso){const step=scale<15?Math.ceil(15/scale):1;content+=line([25,520],[25+step*scale,520],'#173849',3)+'<text x="25" y="507" fill="#173849" font-family="sans-serif" font-size="13">'+step+' m</text>';}
 const label=lang==='en'?(isIso?'Schematic isometric view':'Schematic floor plan'):(isIso?'Isometrische Skizze':'Grundriss-Skizze');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 550" role="img" aria-label="'+label+'"><title>'+label+' – '+escape(p.projekt)+'</title>'+content+'</svg>';
 return {svg,scale,ox,oy,width:W,height:H};
}
