import { useId, useMemo, useRef, useState } from 'react';
import {placeRoofLabels} from '@/lib/calculators/roof-plan-labels.mjs';

export default function RoofThreeD({ geometry, heightAt, navigation = false }) {
  const id = useId();
  const drag = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({x:0,y:0});
  const [angle, setAngle] = useState(35);
  const [elevation, setElevation] = useState(35);
  const [exaggeration, setExaggeration] = useState(10);
  const mesh = useMemo(() => {
    if (!geometry?.valid) return null;
    const yaw = angle * Math.PI / 180, tilt = elevation * Math.PI / 180;
    const point = (x, y, z) => {
      const xx = x - (geometry.length / 2), yy = y - (geometry.width / 2);
      const u = xx * Math.cos(yaw) - yy * Math.sin(yaw), v = xx * Math.sin(yaw) + yy * Math.cos(yaw);
      return { x: u, y: -v * Math.sin(tilt) - z * exaggeration * Math.cos(tilt), depth: v * Math.cos(tilt) - z * exaggeration * Math.sin(tilt) };
    };
    const roofPoint = (x, y) => point(x, y, (geometry.baseThicknessMm + heightAt(geometry, x, y)) / 1000);
    // Divisible by four: the quarter-point drains and central watershed are actual mesh vertices.
    const faces = [], samples = 20;
    // Use exact break-line triangles for the cricket; a mesh for radial/linear roof models.
    if (geometry.surfaceTriangles?.length) {
      geometry.surfaceTriangles.forEach(triangle => {
        const vertices = triangle.map(v => ({x:v.x,y:v.y,z:heightAt(geometry,v.x,v.y)/1000*exaggeration}));
        const [a,b,c] = vertices;
        const u = {x:b.x-a.x,y:b.y-a.y,z:b.z-a.z}, v = {x:c.x-a.x,y:c.y-a.y,z:c.z-a.z};
        let nx=u.y*v.z-u.z*v.y,ny=u.z*v.x-u.x*v.z,nz=u.x*v.y-u.y*v.x;
        if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
        const norm=Math.hypot(nx,ny,nz)||1;
        const light=Math.max(0,(nx*.4-ny*.5+nz*.7681145748)/norm);
        faces.push({ points: triangle.map(v => roofPoint(v.x,v.y)), color:`hsl(187 32% ${58+24*light}%)` });
      });
    } else {
      for (let ix = 0; ix < samples; ix++) for (let iy = 0; iy < samples; iy++) {
        const x0 = ix * geometry.length / samples, x1 = (ix + 1) * geometry.length / samples;
        const y0 = iy * geometry.width / samples, y1 = (iy + 1) * geometry.width / samples;
        const p = [roofPoint(x0, y0), roofPoint(x1, y0), roofPoint(x1, y1), roofPoint(x0, y1)];
        const ratio = heightAt(geometry, (x0 + x1) / 2, (y0 + y1) / 2) / geometry.riseMm;
        faces.push({ points: [p[0], p[1], p[2]], color: `hsl(187 35% ${76 - ratio * 20}%)` }, { points: [p[0], p[2], p[3]], color: `hsl(187 35% ${76 - ratio * 20}%)` });
      }
    }
    const corners = [{ x: 0, y: 0 }, { x: geometry.length, y: 0 }, { x: geometry.length, y: geometry.width }, { x: 0, y: geometry.width }];
    if (geometry.boundarySegments?.length) {
      geometry.boundarySegments.forEach(({from:a,to:b}) => {
        faces.push({points:[point(a.x,a.y,0),point(b.x,b.y,0),roofPoint(b.x,b.y),roofPoint(a.x,a.y)],color:'#b4c4c6'});
      });
    } else corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      faces.push({ points: [point(a.x, a.y, 0), point(b.x, b.y, 0), roofPoint(b.x, b.y), roofPoint(mid.x, mid.y), roofPoint(a.x, a.y)], color: '#b4c4c6' });
    });
    const all = faces.flatMap(face => face.points);
    const minX = Math.min(...all.map(p => p.x)), maxX = Math.max(...all.map(p => p.x));
    const minY = Math.min(...all.map(p => p.y)), maxY = Math.max(...all.map(p => p.y));
    const scale = Math.min(480 / (maxX - minX || 1), 285 / (maxY - minY || 1));
    const project = p => ({ x: 45 + (p.x - minX) * scale, y: 35 + (p.y - minY) * scale });
    // The observer is above the roof: smaller depth is nearer. Paint far faces first.
    faces.sort((a, b) => b.points.reduce((sum, p) => sum + p.depth, 0) / b.points.length - a.points.reduce((sum, p) => sum + p.depth, 0) / a.points.length);
    return { faces: faces.map(face => ({ color: face.color, points: face.points.map(p => { const q = project(p); return `${q.x},${q.y}`; }).join(' ') })), drains: geometry.drains.map((d,i) => ({...project(roofPoint(d.x, d.y)),label:geometry.kind==='polygon-planar'?d.id:`Ablauf ${i+1}`})) };
  }, [geometry, heightAt, angle, elevation, exaggeration]);
  if (!mesh) return null;
  const labels=placeRoofLabels(mesh.drains.map((d,i)=>({key:`drain-${i}`,text:d.label,font:12,point:{x:d.x,y:d.y}})),{minX:10,maxX:560,minY:12,maxY:330});
  return <div>
    <svg viewBox="0 0 570 370" role="img" aria-labelledby={`${id}-title`} style={{ width: '100%', display: 'block', height: 'auto', touchAction: navigation ? 'none' : undefined }}
      onPointerDown={e => { if (!navigation) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,angle,elevation}; }}
      onPointerMove={e => { const d=drag.current; if(!d || d.id!==e.pointerId)return;setAngle(Math.round(((d.angle+(e.clientX-d.x)*.5)%360+360)%360));setElevation(Math.max(15,Math.min(75,Math.round(d.elevation-(e.clientY-d.y)*.3)))); }}
      onPointerUp={() => {drag.current=null;}} onPointerCancel={() => {drag.current=null;}}>
      <title id={`${id}-title`}>{`3D-Ansicht der Gefälle-Vorplanung, Höhe ${exaggeration}-fach überhöht`}</title>
      <rect width="570" height="370" fill="white" />
      <defs><clipPath id={`${id}-viewport`}><rect x="10" y="10" width="550" height="320"/></clipPath></defs>
      <g clipPath={`url(#${id}-viewport)`}><g transform={`translate(${285+pan.x} ${170+pan.y}) scale(${zoom}) translate(-285 -170)`}>
      {mesh.faces.map((face, i) => <polygon key={i} points={face.points} fill={face.color} stroke={geometry.kind === 'cricket' ? '#396873' : face.color} strokeWidth=".5" />)}
      {mesh.drains.map((drain,i)=>{const l=labels.get(`drain-${i}`);return <g key={i}><circle cx={drain.x} cy={drain.y} r="5" fill="#075b82" stroke="white" strokeWidth="2"/>{l.leader&&<line x1={drain.x} y1={drain.y} x2={l.x} y2={l.y-5} stroke="#637b87"/>}<text data-roof-3d-label={i} x={l.x} y={l.y} textAnchor={l.anchor} fontSize="12" paintOrder="stroke" stroke="white" strokeWidth="3" fill="#174b64">{l.text}</text></g>;})}
      </g></g>
      <text x="40" y="347" fontSize="13" fill="#174b64">{`Länge ${geometry.length.toLocaleString('de-DE')} m · Breite ${geometry.width.toLocaleString('de-DE')} m`}</text>
    </svg>
    <p style={{ fontSize: 13 }}>3D aus derselben Höhenfunktion wie die Berechnung. Höhe {exaggeration}-fach überhöht; Umriss und Höhen getrennt betrachten. Keine fotorealistische Darstellung oder Ausführungsfreigabe.</p>
    <div className="calculator-no-print" style={{ display: 'grid', gap: 10 }}>
      {navigation && <><p style={{margin:0}}>Mit dem Finger oder der Maus ziehen, um die Ansicht zu drehen.</p><label>Zoom: {Math.round(zoom*100)} %<input aria-label="3D-Zoom" type="range" min="0.5" max="3" step="0.1" value={zoom} onChange={e=>setZoom(Number(e.target.value))} style={{width:'100%'}}/></label><label>Horizontal verschieben<input aria-label="3D horizontal verschieben" type="range" min="-200" max="200" value={pan.x} onChange={e=>setPan(p=>({...p,x:Number(e.target.value)}))} style={{width:'100%'}}/></label><label>Vertikal verschieben<input aria-label="3D vertikal verschieben" type="range" min="-150" max="150" value={pan.y} onChange={e=>setPan(p=>({...p,y:Number(e.target.value)}))} style={{width:'100%'}}/></label><button type="button" onClick={()=>{setAngle(35);setElevation(35);setExaggeration(10);setZoom(1);setPan({x:0,y:0});}}>Ansicht zurücksetzen</button></>}
      <label>Ansicht drehen: {angle}°<input aria-label="3D-Ansicht drehen" type="range" min="0" max="360" step="5" value={angle} onChange={e => setAngle(Number(e.target.value))} style={{ width: '100%' }} /></label>
      <label>Blickwinkel: {elevation}°<input aria-label="3D-Blickwinkel" type="range" min="15" max="75" step="5" value={elevation} onChange={e => setElevation(Number(e.target.value))} style={{ width: '100%' }} /></label>
      <label>Höhenüberhöhung: {exaggeration}×<input aria-label="3D-Höhenüberhöhung" type="range" min="1" max="20" step="1" value={exaggeration} onChange={e => setExaggeration(Number(e.target.value))} style={{ width: '100%' }} /></label>
    </div>
  </div>;
}
