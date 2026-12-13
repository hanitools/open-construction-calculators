// Schematic drawings derived only from available dimensions.
// The geometry is to scale within each panel; missing dimensions are never invented.
const pos=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
const dimensions=(...values)=>values.every(pos);
const cap=60;
function evenlySpaced(count,step,total){
 if(!Number.isSafeInteger(count)||count<1||count>cap)return null;
 return Array.from({length:Math.max(0,count-1)},(_,i)=>(i+1)*step).filter(x=>x>0&&x<total);
}
export function estimateSketch(key,d,r){
 if(!d||!r)return null;
 switch(key){
 case 'concrete':
  if(!dimensions(d.length,d.width,d.thickness))return null;
  return {panels:[{title:['Draufsicht','Plan view'],width:d.length,height:d.width,kind:'rect'},
    {title:['Längsschnitt','Longitudinal section'],width:d.length,height:d.thickness,kind:'rect'}]};
 case 'excavation':
  if(!dimensions(d.length,d.width,d.depth))return null;
  return {panels:[{title:['Grundriss – rechteckige Baugrube','Rectangular excavation plan'],width:d.length,height:d.width,kind:'excavation'},
    {title:['Schematischer Längsschnitt ohne Böschung/Verbau','Section without slopes or shoring'],width:d.length,height:d.depth,kind:'excavation'}]};
 case 'decking': {
  if(!dimensions(d.deckLengthM,d.deckWidthM,d.boardWidthMm)||!Number.isFinite(d.gapMm)||d.gapMm<0)return null;
  const face=d.boardWidthMm/1000,gap=d.gapMm/1000;
  const segs=r.boards>cap?null:Array.from({length:r.boards},(_,i)=>{
    const start=i*(face+gap),end=Math.min(start+face,d.deckWidthM);return {start,end};
  }).filter(s=>s.start<s.end);
  return {panels:[{title:['Draufsicht – Dielen in Längsrichtung','Plan – boards along the long run'],width:d.deckLengthM,height:d.deckWidthM,kind:'decking',segments:segs}],detail:segs===null?['Bei mehr als 60 Dielen wird nur der Umriss gezeigt.','Above 60 boards only the outline is shown.']:undefined};
 }
 case 'wallpaper': {
  if(!dimensions(d.wallLengthM,d.wallHeightM,d.rollWidthM))return null;
  const lines=evenlySpaced(r.strips,d.rollWidthM,d.wallLengthM);
  return {panels:[{title:['Wandansicht – gerade Bahnen','Wall elevation – straight drops'],width:d.wallLengthM,height:d.wallHeightM,kind:'wallpaper',lines}],detail:lines===null?['Bei mehr als 60 Bahnen wird nur der Umriss gezeigt.','Above 60 drops only the outline is shown.']:undefined};
 }
 case 'fence': {
  if(!dimensions(d.lengthM,r.panelWidthM)||!Number.isFinite(d.gateWidthM)||d.gateWidthM<0||d.gateWidthM>=d.lengthM)return null;
  const lines=evenlySpaced(r.panels,r.panelWidthM,r.netM);
  return {panels:[{title:['Gerader Zaun – horizontale Längen maßstäblich','Straight fence – horizontal lengths to scale'],width:d.lengthM,height:null,kind:'fence',lines,gate:d.gateWidthM,panelRun:r.netM}],detail:lines===null?['Bei mehr als 60 Feldern bleiben Zwischenpfosten ausgeblendet.','Above 60 panels intermediate posts are hidden.']:undefined};
 }
 default:return null;
 }
}
export function fitRect(width,height,maxWidth,maxHeight){
 if(!dimensions(width,height,maxWidth,maxHeight))throw new RangeError('Invalid diagram dimensions');
 const scale=Math.min(maxWidth/width,maxHeight/height);
 return {width:width*scale,height:height*scale,scale};
}
const ns='http://www.w3.org/2000/svg';
function node(name,attrs={},text){const el=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el}
export function renderEstimateSketch(container,model,language='de'){
 container.replaceChildren();if(!model)return null;const i=language==='en'?1:0;
 const w=640,panelH=254,h=model.panels.length*panelH+(model.detail?28:0);
 const svg=node('svg',{xmlns:ns,viewBox:'0 0 '+w+' '+h,role:'img','aria-label':model.panels.map(p=>p.title[i]).join(', ')});
 const fmt=v=>new Intl.NumberFormat(i?'en-GB':'de-DE',{maximumFractionDigits:3}).format(v)+' m';
 const text=(x,y,t,attrs={})=>svg.append(node('text',{x,y,'font-family':'system-ui,sans-serif','font-size':14,fill:'#173849',...attrs},t));
 const line=(x1,y1,x2,y2,attrs={})=>svg.append(node('line',{x1,y1,x2,y2,stroke:'#32515c','stroke-width':1.4,...attrs}));
 const rect=(x,y,width,height,attrs={})=>svg.append(node('rect',{x,y,width,height,fill:'#e1edea',stroke:'#17695e','stroke-width':1.6,...attrs}));
 svg.append(node('rect',{x:0,y:0,width:w,height:h,fill:'#fff'}));
 model.panels.forEach((p,n)=>{
  const y0=n*panelH;text(20,y0+24,p.title[i],{'font-size':16,'font-weight':600});
  if(p.kind==='fence'){
   const x=75,y=y0+120,ww=490,scale=ww/p.width;
   line(x,y,x+ww,y,{stroke:'#17695e','stroke-width':4});
   for(const v of [0,...(p.lines||[]),p.panelRun,p.width])line(x+v*scale,y-16,x+v*scale,y+16,{'stroke-width':3});
   if(p.gate>0){line(x+p.panelRun*scale,y,x+ww,y,{stroke:'#c17d35','stroke-width':6,'stroke-dasharray':'7 4'});text(x+(p.panelRun+p.gate/2)*scale,y-24,i?'Gate':'Tor',{'text-anchor':'middle'})}
   line(x,y+37,x+ww,y+37);line(x,y+30,x,y+44);line(x+ww,y+30,x+ww,y+44);text(x+ww/2,y+60,fmt(p.width),{'text-anchor':'middle'});
   text(20,y0+229,i?'No height or post foundation calculated.':'Zaunhöhe und Pfostenfundamente nicht berechnet.',{'font-size':12});return;
  }
  const fitted=fitRect(p.width,p.height,490,135),x=75+(490-fitted.width)/2,y=y0+54+(135-fitted.height)/2;
  rect(x,y,fitted.width,fitted.height,p.kind==='excavation'?{fill:'#f1e4d4',stroke:'#a46c36'}:{});
  if(p.kind==='decking'&&p.segments){for(const s of p.segments)rect(x,y+s.start*fitted.scale,fitted.width,(s.end-s.start)*fitted.scale,{fill:'#cfab80',stroke:'#866443','stroke-width':.5})}
  if(p.kind==='wallpaper'&&p.lines){for(const v of p.lines)line(x+v*fitted.scale,y,x+v*fitted.scale,y+fitted.height,{stroke:'#78999b','stroke-dasharray':'4 2'})}
  const dy=y+fitted.height+19,dx=x-15;
  line(x,dy,x+fitted.width,dy);line(x,dy-5,x,dy+5);line(x+fitted.width,dy-5,x+fitted.width,dy+5);
  text(x+fitted.width/2,dy+18,fmt(p.width),{'text-anchor':'middle'});
  line(dx,y,dx,y+fitted.height);line(dx-5,y,dx+5,y);line(dx-5,y+fitted.height,dx+5,y+fitted.height);
  text(dx-8,y+fitted.height/2,fmt(p.height),{'text-anchor':'end','dominant-baseline':'middle','font-size':12});
 });
 if(model.detail)text(20,h-9,model.detail[i],{'font-size':12});
 container.append(svg);return svg;
}
