import {useEffect,useId,useRef,useState} from 'react';
import RoofThreeD from './RoofThreeD';
import {placeRoofLabels} from '@/lib/calculators/roof-plan-labels.mjs';
import {polygonRoofHeightMmAt} from '@/lib/calculators/polygon-roof.mjs';
const fmt=(n,d=2)=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:d});
export default function PolygonRoofViews({model,cuts,selectedDrain,onDrainMove,onPlaceDrain,placing,onSelectDrain}){
 const id=useId(),svgRef=useRef(null),drag=useRef(null);const[view,setView]=useState('top'),[ghost,setGhost]=useState(null),[notice,setNotice]=useState('');
 useEffect(()=>{setNotice('');setGhost(null);drag.current=null;},[model]);
 const polygon=model.polygon;const minX=Math.min(...polygon.map(p=>p.x)),maxX=Math.max(...polygon.map(p=>p.x)),minY=Math.min(...polygon.map(p=>p.y)),maxY=Math.max(...polygon.map(p=>p.y));
 const W=maxX-minX,H=maxY-minY,scale=Math.min(560/W,350/H),left=(720-W*scale)/2,top=60+(350-H*scale)/2;
 const x=v=>left+(v-minX)*scale,y=v=>top+(maxY-v)*scale;
 const maxRise=model.riseMm,minRise=model.minRiseMm??Math.min(...model.drains.map(d=>d.offsetMm||0));
 const ground=model.layers?.baseThicknessMm??0,start=model.layers?.startThicknessMm??0;
 function coords(e){const c=svgRef.current.createSVGPoint();c.x=e.clientX;c.y=e.clientY;const p=c.matrixTransform(svgRef.current.getScreenCTM().inverse());return{x:Math.round((minX+(p.x-left)/scale)*100)/100,y:Math.round((maxY-(p.y-top)/scale)*100)/100};}
 function pointerMove(e){if(drag.current?.pointerId===e.pointerId)setGhost({...coords(e),id:drag.current.id});}
 function pointerUp(e){if(!drag.current||drag.current.pointerId!==e.pointerId)return;const p=coords(e),d=drag.current;drag.current=null;setGhost(null);if(svgRef.current.hasPointerCapture(e.pointerId))svgRef.current.releasePointerCapture(e.pointerId);const result=onDrainMove(d.id,p);setNotice(result===false?'Der Ablauf muss innerhalb der Dachfläche liegen.':'');}
 function gradient(triangle,i){const ps=triangle.map(p=>({x:x(p.x),y:y(p.y),h:polygonRoofHeightMmAt(model,p.x,p.y)}));const[a,b,c]=ps,dx1=b.x-a.x,dy1=b.y-a.y,dx2=c.x-a.x,dy2=c.y-a.y,det=dx1*dy2-dx2*dy1;
  const gx=((b.h-a.h)*dy2-(c.h-a.h)*dy1)/det,gy=(dx1*(c.h-a.h)-dx2*(b.h-a.h))/det,n=gx*gx+gy*gy;
  if(!Number.isFinite(n)||n<1e-10)return null;
  return {id:`${id}-h-${i}`,x1:a.x+gx*(minRise-a.h)/n,y1:a.y+gy*(minRise-a.h)/n,x2:a.x+gx*(maxRise-a.h)/n,y2:a.y+gy*(maxRise-a.h)/n};
 }
 const labelPositions=placeRoofLabels([
  ...model.drains.map(d=>({key:`drain-${d.id}`,text:`${d.id} · ${fmt(d.offsetMm||0)} mm`,font:16,point:{x:x(d.x),y:y(d.y)}})),
  ...cuts.flatMap(c=>[c.from,c.to].flatMap((p,i)=>p.x>=minX&&p.x<=maxX&&p.y>=minY&&p.y<=maxY?[{key:`cut-${c.id}-${i}`,text:`${c.id}${i+1}`,font:15,point:{x:x(p.x),y:y(p.y)}}]:[]))
 ]);
 function planLabel(key){const l=labelPositions.get(key);if(!l)return null;return <g pointerEvents="none">{l.leader&&<line data-label-leader="true" x1={l.point.x} y1={l.point.y} x2={l.x} y2={l.y-5} stroke="#637b87" strokeWidth="1"/>}<text data-plan-label={key} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={l.font} paintOrder="stroke" stroke="white" strokeWidth="5" fill="#153e51">{l.text}</text></g>;}
 const gradients=model.surfaceTriangles.map(gradient);
 const stops=<><stop offset="0" stopColor="#d9edf3"/><stop offset=".5" stopColor="#77b9c4"/><stop offset="1" stopColor="#d5b877"/></>;
 function saveSvg(){const clone=svgRef.current.cloneNode(true);clone.querySelectorAll('[data-drag-only]').forEach(n=>n.remove());clone.setAttribute('xmlns','http://www.w3.org/2000/svg');const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='hani-tools-dachplan.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <section id="polygon-plan-views" tabIndex={-1} className="polygon-roof-views" style={{scrollMarginTop:110}}>
  <div className="polygon-tabs calculator-no-print" role="group" aria-label="Planansicht wählen">{[['top','Draufsicht'],['side','Schnitte'],['3d','3D-Ansicht']].map(([v,label])=><button key={v} type="button" aria-pressed={view===v} onClick={()=>setView(v)}>{label}</button>)}</div>
  <section className="polygon-view-panel" style={{display:view==='top'?'block':'none'}}>
   <h2>Draufsicht und Höhen</h2>
   <p className="calculator-no-print">{placing?'Klicke in die Dachfläche, um den gewählten Ablauf zu platzieren.':'Ablauf antippen und ziehen; beim Loslassen wird der Plan neu berechnet. Exakte Koordinaten stehen in der Eingabe.'}</p>
   {notice&&<p className="calculator-no-print" role="status">{notice}</p>}
   <svg ref={svgRef} className="polygon-top-svg" viewBox="0 0 720 520" role="img" aria-label="Polygonaler Dachplan mit Abläufen, Höhen und Schnittlinien" onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={()=>{drag.current=null;setGhost(null)}} onClick={e=>{if(placing){const result=onPlaceDrain(coords(e));if(result===false)setNotice('Bitte innerhalb der Dachfläche platzieren.');}}} style={{display:'block',width:'100%',background:'white',touchAction:'none',fontFamily:'Arial,sans-serif'}}>
    <title>{`Dachplan ${fmt(W)} mal ${fmt(H)} Meter, ${model.drains.length} Abläufe`}</title>
    <defs><clipPath id={`${id}-cuts`}><rect x={left} y={top} width={W*scale} height={H*scale}/></clipPath>{gradients.map(g=>g&&<linearGradient key={g.id} {...g} gradientUnits="userSpaceOnUse">{stops}</linearGradient>)}<linearGradient id={`${id}-legend`}>{stops}</linearGradient></defs>
    {model.surfaceTriangles.map((triangle,i)=><polygon key={i} points={triangle.map(p=>`${x(p.x)},${y(p.y)}`).join(' ')} fill={gradients[i]?`url(#${gradients[i].id})`:'#d9edf3'} stroke={gradients[i]?`url(#${gradients[i].id})`:'#d9edf3'} strokeWidth=".6"/>)}
    <polygon points={polygon.map(p=>`${x(p.x)},${y(p.y)}`).join(' ')} fill="none" stroke="#174b64" strokeWidth="2.5"/>
    {model.lines.map((l,i)=><line key={i} x1={x(l.from.x)} y1={y(l.from.y)} x2={x(l.to.x)} y2={y(l.to.y)} stroke={l.kind==='ridge'?'#93550c':'#187789'} strokeDasharray={l.kind==='ridge'?'8 4':undefined} strokeWidth="2"/>)}
    {cuts.map(c=><g key={c.id}><line clipPath={`url(#${id}-cuts)`} x1={x(c.from.x)} y1={y(c.from.y)} x2={x(c.to.x)} y2={y(c.to.y)} stroke="#454f57" strokeDasharray="5 5"/>{planLabel(`cut-${c.id}-0`)}{planLabel(`cut-${c.id}-1`)}</g>)}
    {model.drains.map(d=><g key={d.id} data-drain-id={d.id} role="button" tabIndex="0" aria-label={`Ablauf ${d.id} auswählen`} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelectDrain(d.id)}}} onPointerDown={e=>{if(placing)return;e.preventDefault();e.stopPropagation();onSelectDrain(d.id);drag.current={id:d.id,pointerId:e.pointerId};svgRef.current.setPointerCapture(e.pointerId)}} style={{cursor:'grab'}}><circle cx={x(d.x)} cy={y(d.y)} r={selectedDrain===d.id?10:8} fill="#075d7b" stroke="white" strokeWidth="3"/>{planLabel(`drain-${d.id}`)}</g>)}
    {ghost&&<circle data-drag-only="true" className="calculator-no-print" cx={x(ghost.x)} cy={y(ghost.y)} r="10" stroke="#b76a18" strokeWidth="3" fill="white" opacity=".8"/>}
    <g fontSize="14" fill="#174b64"><line x1={x(minX)} y1={y(minY)+26} x2={x(maxX)} y2={y(minY)+26} stroke="#748b96"/><text x={x((minX+maxX)/2)} y={y(minY)+46} textAnchor="middle">{`Außenmaß x: ${fmt(W)} m`}</text><text x="22" y="235" transform="rotate(-90 22 235)" textAnchor="middle">{`Außenmaß y: ${fmt(H)} m`}</text><rect x="190" y="480" width="250" height="12" fill={`url(#${id}-legend)`}/><text x="180" y="491" textAnchor="end">{`${fmt(minRise)} mm`}</text><text x="450" y="491">{`${fmt(maxRise)} mm`}</text></g>
    <text x="360" y="514" textAnchor="middle" fontSize="12" fill="#344955">Generiert mit Hani Tools · www.hanitools.de</text>
   </svg>
   <p>Koordinatenursprung des Planbildes: x {fmt(model.origin.x)} m / y {fmt(model.origin.y)} m. Farben: zusätzliche Höhe über Grunddämmung und Anfangsdicke. Blau: Kehlen, Braun gestrichelt: Grate, Grau: Schnittlinien. Aussparungen gehören nicht zur Dachfläche.</p>
   <button className="calculator-no-print" type="button" onClick={saveSvg}>Draufsicht als SVG herunterladen</button>
  </section>
  <section className="polygon-view-panel" style={{display:view==='side'?'block':'none'}}><h2>Eigene Schnitte</h2>{cuts.map(c=>{
   const result=c.result;return <section key={c.id} className="polygon-cut"><h3>{`Schnitt ${c.id}1–${c.id}2`}</h3>{!result?.segments?.length?<p role="status">Die Linie schneidet die Dachfläche nicht.</p>:<CutDrawing cut={c} ground={ground} start={start}/>}</section>;
  })}<p>Die Höhe ist überhöht dargestellt. Unterbrechungen im Schnitt zeigen Bereiche außerhalb der Dachfläche; dort wird kein Dachaufbau erfunden.</p></section>
  <section className="polygon-view-panel" style={{display:view==='3d'?'block':'none'}}><h2>3D-Ansicht</h2><div className="calculator-no-print"><RoofThreeD geometry={model} heightAt={polygonRoofHeightMmAt} navigation/></div><div className="calculator-print-only"><RoofThreeD geometry={model} heightAt={polygonRoofHeightMmAt}/></div></section>
  <style>{`@media print{.polygon-view-panel{display:block!important;break-inside:auto}.polygon-cut{break-inside:avoid}.polygon-top-svg{max-height:86mm!important}.polygon-tabs{display:none!important}}`}</style>
 </section>;
}
function CutDrawing({cut,ground,start}){
 const r=cut.result;const length=r.lengthM;
 const samples=r.segments.flatMap(s=>s.samples);const highest=Math.max(...samples.map(p=>p.heightMm));const total=ground+start+Math.max(highest,1),px=d=>55+d/length*570,py=h=>155-(ground+start+h)/total*100,groundY=155-ground/total*100;
 return <><svg viewBox="0 0 680 205" role="img" aria-label={`Dachschnitt ${cut.id}`} style={{display:'block',width:'100%',background:'white'}}><title>{`Schnitt ${cut.id} mit ${r.segments.length} Dachabschnitten`}</title>{r.segments.map((segment,i)=>{const pts=segment.samples;return <g key={i}>{ground>0&&<rect x={px(pts[0].distanceM)} y={groundY} width={px(pts.at(-1).distanceM)-px(pts[0].distanceM)} height={155-groundY} fill="#e5dcc5"/>}<polygon points={`${px(pts[0].distanceM)},${groundY} ${pts.map(p=>`${px(p.distanceM)},${py(p.heightMm)}`).join(' ')} ${px(pts.at(-1).distanceM)},${groundY}`} fill="#c5e1e7"/><polyline points={pts.map(p=>`${px(p.distanceM)},${py(p.heightMm)}`).join(' ')} fill="none" stroke="#08738a" strokeWidth="3"/></g>})}<g fontSize="14" fill="#174b64"><text x="55" y="25">{`Gesamtdicke im Schnitt bis ${fmt(ground+start+highest)} mm · Höhe überhöht`}</text><line x1="55" y1="155" x2="625" y2="155" stroke="#778d98"/><text x="55" y="180">{`${cut.id}1 · 0 m`}</text><text x="625" y="180" textAnchor="end">{`${cut.id}2 · ${fmt(length)} m`}</text></g></svg><p>Länge {fmt(length)} m; {r.segments.length} Dachabschnitt{r.segments.length===1?'':'e'}. Grunddämmung {fmt(ground)} mm, Anfangsdicke {fmt(start)} mm, höchste zusätzliche Höhe {fmt(highest)} mm.</p></>;
}

