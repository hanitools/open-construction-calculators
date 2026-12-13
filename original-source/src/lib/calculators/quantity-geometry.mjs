import {roofDxfDocument} from './roof-geometry.mjs';
const point=(x,y,z)=>({x,y,z});
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export function gableDimensions(length,span,pitch){
 if(!finite(length,.5,1000)||!finite(span,.5,1000)||!finite(pitch,5,75))return {valid:false,errors:['Dachlänge/-breite: 0,5–1.000 m; Neigung: 5–75°.']};
 const rad=pitch*Math.PI/180,rafter=span/2/Math.cos(rad),rise=span/2*Math.tan(rad);
 return {valid:true,length,span,pitch,rafter,rise,areaM2:2*length*rafter,ridgeLength:length,vergeLength:4*rafter};
}
export function quantityModel({kind,width,depth,height,thickness=.01,layers=[],pitch=35,layout=null,label=''}){
 const fail=message=>({valid:false,errors:[message]});
 if(!['floor','wall','window','gable'].includes(kind))return fail('Unbekannter Ansichtsfall.');
 if(!finite(width,.001,10000)||!finite(kind==='floor'||kind==='gable'?depth:height,.001,10000)||!finite(thickness,.0001,2))return fail('Bitte Maße und Aufbaustärke für die Ansicht vollständig eingeben.');
 const W=width,D=kind==='floor'?depth:kind==='gable'?depth:thickness,H=kind==='floor'?thickness:height;
 const model={valid:true,errors:[],kind,label,width:W,depth:D,height:H,thickness,layers,layout,notes:[]};
 if(kind==='gable'){
  const g=gableDimensions(width,depth,pitch);if(!g.valid)return g;Object.assign(model,{height:g.rise,gable:g});
  const a=point(0,0,0),b=point(W,0,0),c=point(W,D,0),d=point(0,D,0),e=point(0,D/2,g.rise),f=point(W,D/2,g.rise);
  model.faces=[{points:[a,b,f,e],color:'#5e8b9b'},{points:[e,f,c,d],color:'#87acb3'},{points:[a,e,d],color:'#d8cfb8'},{points:[b,c,f],color:'#c3bcad'},{points:[a,d,c,b],color:'#c3cdd0'}];
  model.cut=[{x:0,y:0},{x:D/2,y:g.rise},{x:D,y:0}];model.notes.push('Symmetrisches Satteldach ohne Überstände, Gauben oder Öffnungen. Die Fläche ist die geneigte Fläche beider Dachseiten.');
 }else{
  const a=point(0,0,0),b=point(W,0,0),c=point(W,D,0),d=point(0,D,0),e=point(0,0,H),f=point(W,0,H),g=point(W,D,H),h=point(0,D,H);
  model.faces=[{points:[a,b,f,e],color:kind==='window'?'#b8dce8':'#bfd8df'},{points:[b,c,g,f],color:'#96b3be'},{points:[c,d,h,g],color:'#bad0d7'},{points:[d,a,e,h],color:'#a7bfca'},{points:[e,f,g,h],color:'#d9e6e7'},{points:[a,d,c,b],color:'#9cabb4'}];
  if(kind==='floor')model.notes.push('Rechteckige Rechenfläche; Anschnitt und Reststück-Wiederverwendung sind gesondert zu prüfen.');
  if(kind==='window')model.notes.push('Symbolische Elementhülle mit den eingegebenen Außenmaßen; keine Profil-, Beschlag- oder Fertigungszeichnung.');
  if(kind==='wall')model.notes.push('Rechteckige Rechenfläche ohne Öffnungen; die Aufbauansicht ersetzt keinen Systemnachweis.');
 }
 return model;
}
export function projectQuantityModel(model,{angle=35,elevation=30,verticalScale=1}={}){
 if(!model?.valid)return null;
 const yaw=angle*Math.PI/180,tilt=elevation*Math.PI/180;
 const p=v=>{const x=v.x-model.width/2,y=v.y-model.depth/2,z=v.z*verticalScale,u=x*Math.cos(yaw)-y*Math.sin(yaw),r=x*Math.sin(yaw)+y*Math.cos(yaw);return {x:u,y:-r*Math.sin(tilt)-z*Math.cos(tilt),depth:r*Math.cos(tilt)-z*Math.sin(tilt)};};
 const faces=model.faces.map(face=>({...face,points:face.points.map(p)})),all=faces.flatMap(f=>f.points);
 const minX=Math.min(...all.map(p=>p.x)),maxX=Math.max(...all.map(p=>p.x)),minY=Math.min(...all.map(p=>p.y)),maxY=Math.max(...all.map(p=>p.y));
 const scale=Math.min(540/(maxX-minX||1),320/(maxY-minY||1));
 return faces.sort((a,b)=>b.points.reduce((s,v)=>s+v.depth,0)/b.points.length-a.points.reduce((s,v)=>s+v.depth,0)/a.points.length).map(face=>({...face,screen:face.points.map(p=>({x:(720-(maxX-minX)*scale)/2+(p.x-minX)*scale,y:60+(320-(maxY-minY)*scale)/2+(p.y-minY)*scale}))}));
}
export function quantityModelDxf(model){
 if(!model?.valid)throw Error('Keine gültige Geometrie zum Exportieren.');
 const mm=p=>({x:p.x*1000,y:p.y*1000,z:p.z*1000});
 return roofDxfDocument({faces:model.faces.map(f=>({points:f.points.map(mm),layer:'MODEL'})),annotations:[{position:{x:0,y:model.depth*1000+500},value:'Hani Tools - schematic quantity model, mm; no manufacturer/structural approval'}]});
}
