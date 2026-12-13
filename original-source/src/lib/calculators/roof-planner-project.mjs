export const ROOF_PROJECT_SCHEMA = 'hani-roof-project-v1';
export function defaultRoofProject(shape='rectangle') {
  const isL=shape==='l';
  return {schema:ROOF_PROJECT_SCHEMA,title:isL?'L-Dach – Beispiel':'Dach – Beispiel',shape,width:isL?12:20,height:isL?10:20,notchWidth:6,notchHeight:4,slope:2,baseThicknessMm:80,startThicknessMm:30,maxThicknessMm:600,material:'PIR',drains:isL?[{id:'D1',x:3,y:3,offsetMm:0},{id:'D2',x:9,y:3,offsetMm:0},{id:'D3',x:3,y:8,offsetMm:0}]:[{id:'D1',x:5,y:10,offsetMm:0},{id:'D2',x:15,y:10,offsetMm:0}],cuts:[{id:'A',from:{x:0,y:isL?3:10},to:{x:isL?12:20,y:isL?3:10}},{id:'B',from:{x:isL?3:5,y:0},to:{x:isL?3:5,y:isL?10:20}}]};
}
export function roofProjectFromDimensions(length, width) {
  const validDimension = value => Number.isFinite(value) && value >= .5 && value <= 100;
  if (!validDimension(length) || !validDimension(width)) return null;

  const example = defaultRoofProject();
  const scale = ({ x, y }) => ({
    x: x / example.width * length,
    y: y / example.height * width,
  });
  return {
    ...example,
    title: 'Dach aus Schnellrechner',
    width: length,
    height: width,
    notchWidth: example.notchWidth / example.width * length,
    notchHeight: example.notchHeight / example.height * width,
    drains: example.drains.map(drain => ({ ...drain, ...scale(drain) })),
    cuts: example.cuts.map(cut => ({ ...cut, from: scale(cut.from), to: scale(cut.to) })),
  };
}
function number(value,min,max,name){if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw Error(`${name}: Zahl zwischen ${min} und ${max} erforderlich.`);return value;}
function point(value,name){if(!value||typeof value!=='object')throw Error(`${name}: Koordinaten fehlen.`);return{x:number(value.x,0,100,`${name} x`),y:number(value.y,0,100,`${name} y`)};}
export function parseRoofProject(text) {
  if(typeof text!=='string'||new TextEncoder().encode(text).length>200000)throw Error('Die Projektdatei darf höchstens 200 kB groß sein.');
  let o;try{o=JSON.parse(text);}catch{throw Error('Die Datei enthält kein gültiges JSON.');}
  if(!o||o.schema!==ROOF_PROJECT_SCHEMA)throw Error('Unbekanntes Projektformat. Erwartet wird ein Hani-Tools-Dachprojekt Version 1.');
  if(!['rectangle','l','polygon'].includes(o.shape))throw Error('Unbekannte Dachform.');
  if(typeof o.title!=='string'||o.title.length>80)throw Error('Der Projektname darf höchstens 80 Zeichen enthalten.');
  if(!['EPS','XPS','PIR','Mineralwolle'].includes(o.material))throw Error('Unbekannter Dämmstoff.');
  if(!Array.isArray(o.drains)||o.drains.length<1||o.drains.length>4)throw Error('Ein bis vier Abläufe sind erforderlich.');
  const ids=new Set();
  const drains=o.drains.map(d=>{if(typeof d.id!=='string'||!/^D[1-9][0-9]?$/.test(d.id)||ids.has(d.id))throw Error('Die Ablaufkennungen müssen eindeutig sein.');ids.add(d.id);return{id:d.id,...point(d,'Ablauf'),offsetMm:number(d.offsetMm,0,1000,'Ablaufhöhe')};});
  if(!Array.isArray(o.cuts)||o.cuts.length<1||o.cuts.length>3)throw Error('Ein bis drei Schnittlinien sind erforderlich.');
  const cuts=o.cuts.map((c,i)=>({id:String.fromCharCode(65+i),from:point(c.from,'Schnittanfang'),to:point(c.to,'Schnittende')}));
  const result={schema:ROOF_PROJECT_SCHEMA,title:o.title,shape:o.shape,width:number(o.width,.5,100,'Dachlänge'),height:number(o.height,.5,100,'Dachbreite'),notchWidth:number(o.notchWidth,0,100,'Aussparungsbreite'),notchHeight:number(o.notchHeight,0,100,'Aussparungstiefe'),slope:number(o.slope,.5,10,'Gefälle'),baseThicknessMm:number(o.baseThicknessMm,0,500,'Grunddämmung'),startThicknessMm:number(o.startThicknessMm,0,500,'Anfangsdicke'),maxThicknessMm:number(o.maxThicknessMm,1,2000,'Maximale Aufbauhöhe'),material:o.material,drains,cuts};
  if(o.shape==='polygon'){if(!Array.isArray(o.polygon)||o.polygon.length<4||o.polygon.length>40)throw Error('Vier bis 40 Eckpunkte sind erforderlich.');result.polygon=o.polygon.map(p=>point(p,'Eckpunkt'));}
  return result;
}
export function serializeRoofProject(project){const safe=parseRoofProject(JSON.stringify(project));return JSON.stringify(safe,null,2)+'\n';}
export function roofProjectPolygon(project) {
  if(project.shape==='polygon')return project.polygon;
  const W=project.width,H=project.height;
  if(project.shape==='rectangle')return[{x:0,y:0},{x:W,y:0},{x:W,y:H},{x:0,y:H}];
  const x=W-project.notchWidth,y=H-project.notchHeight;
  return[{x:0,y:0},{x:W,y:0},{x:W,y:y},{x:x,y:y},{x:x,y:H},{x:0,y:H}];
}
