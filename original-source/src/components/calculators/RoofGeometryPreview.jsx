import { useId, useState } from 'react';
import { roofGeometryDxf, roofHeightMmAt } from '@/lib/calculators/roof-geometry.mjs';
import RoofThreeD from './RoofThreeD';
const fmt = value => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(value);

const roofLineStyles = {
  valley: { label: 'Kehle', color: '#08738a' },
  ridge: { label: 'First / Hochlinie', color: '#9a4e00', dash: '8 4' },
  hip: { label: 'Grat', color: '#713f85', dash: '3 4' },
  drain: { label: 'Entwässerungslinie', color: '#245b70' },
};

export default function RoofGeometryPreview({ geometry, layers, heightAt = roofHeightMmAt, exportDxf = roofGeometryDxf }) {
  const id = useId();
  const [view, setView] = useState('top');
  if (!geometry?.valid) return null;
  const { length: L, width: B, riseMm, section } = geometry;
  const isCricket = geometry.kind === 'cricket';
  const isPlanar = geometry.mode?.endsWith('_planar');
  const hasFaces = Boolean(geometry.surfaceTriangles?.length);
  const groundMm = layers?.groundMm ?? geometry.baseThicknessMm;
  const startMm = layers?.startMm ?? 0;
  const scale = Math.min(430 / L, 230 / B);
  const x = value => 65 + value * scale, y = value => 280 - value * scale;
  // Cricket quarter points lie exactly on non-differentiable valley edges.
  // Place arrows inside the planar faces, where the local gradient is defined.
  const flowXs = isCricket ? [.3, .7] : [.25, .75];
  const flowYs = isCricket ? [.4, .6] : [.25, .75];
  const flows = flowXs.flatMap(fx => flowYs.map(fy => {
    const point = { x: fx * L, y: fy * B }, ex = L * 1e-5, ey = B * 1e-5;
    const dx = -(heightAt(geometry, point.x + ex, point.y) - heightAt(geometry, point.x - ex, point.y)) / (2 * ex);
    const dy = -(heightAt(geometry, point.x, point.y + ey) - heightAt(geometry, point.x, point.y - ey)) / (2 * ey);
    const magnitude = Math.hypot(dx, dy), step = Math.min(L, B) * .13;
    return magnitude > 1e-7 ? { from: point, to: { x: point.x + dx / magnitude * step, y: point.y + dy / magnitude * step } } : null;
  })).filter(Boolean);
  const planLines = Object.entries(roofLineStyles).flatMap(([kind, style]) => {
    const length = geometry.lines.filter(line => line.kind === kind)
      .reduce((sum, { from, to }) => sum + Math.hypot(to.x - from.x, to.y - from.y), 0);
    return length > 0 ? [{ kind, ...style, length }] : [];
  });
  const sections = [{ label: 'A–B', ...section }, ...(geometry.crossSection ? [{ label: 'C–D', ...geometry.crossSection }] : [])];
  function downloadDxf() {
    const url = URL.createObjectURL(new Blob([exportDxf(geometry)], { type: 'application/dxf' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `hani-tools-gefaelle-${geometry.mode}-${L}x${B}m.dxf`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="roof-geometry-preview" aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`} style={{ fontSize: 20, fontWeight: 750 }}>Dachplan: Draufsicht, Schnitt und 3D</h3>
    <p>{geometry.label}. Länge = x, Breite = y; vorne liegt bei y = 0.</p>
    {geometry.kind === 'linear-valley' && <p>Das Modell führt Wasser von beiden Dachkanten zur Mitte. Die Kehle ist in Längsrichtung waagerecht. Ablaufpunkte und Kehlgefälle separat planen.</p>}
    {isPlanar && <p>Gefälle der ebenen Flächen: {fmt(geometry.slope)} %. Gefälle entlang der 45°-Kehlen: {fmt(geometry.valleySlopePercent)} %. Die Abläufe liegen im Modell auf gleicher Höhe.</p>}
    <div className="calculator-no-print" role="group" aria-label="Planansicht wählen" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '14px 0' }}>
      {[['top','Draufsicht'],['side','Seitenansicht'],['3d','3D-Ansicht']].map(([key,label]) => <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)} style={{ minHeight: 44, padding: '10px 16px', borderRadius: 8, border: '1px solid #b5cbd2', fontWeight: 700, background: view === key ? '#174b64' : 'white', color: view === key ? 'white' : '#174b64' }}>{label}</button>)}
    </div>
    <div className="roof-view-panel" style={{ display: view === 'top' ? 'block' : 'none' }}>
      <h4>Draufsicht</h4>
      <svg viewBox="0 0 570 340" role="img" aria-labelledby={`${id}-top-title`} style={{ display: 'block', width: '100%', height: 'auto' }}>
        <title id={`${id}-top-title`}>{isCricket ? `Dachreiter zwischen zwei Abläufen: ${fmt(L)} × ${fmt(B)} m` : `Gefälle-Vorplanung: ${fmt(L)} × ${fmt(B)} m, ${fmt(geometry.slope)} Prozent`}</title>
        <rect width="570" height="340" fill="white" />
        <defs><marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#08738a" /></marker></defs>
        <g fontFamily="Arial, sans-serif" fontSize="14" fill="#163c50" strokeWidth="2">
          <text x="65" y="22" fontWeight="bold">Draufsicht · hinten (y = Breite)</text>
          <rect x={x(0)} y={y(B)} width={L * scale} height={B * scale} fill="#e9f4f7" stroke="#245b70" />
          {isPlanar && geometry.surfaceTriangles?.map((triangle,i) => <polygon key={i} points={triangle.map(v=>`${x(v.x)},${y(v.y)}`).join(' ')} fill="#e5f0f4" stroke="none" />)}
          {isCricket && <polygon points={geometry.footprint.map(v => `${x(v.x)},${y(v.y)}`).join(' ')} fill="#c0dfe4" stroke="#6d858e" />}
          {geometry.lines.map(({ kind, from, to }, index) => {
            const style = roofLineStyles[kind];
            return <line key={index} x1={x(from.x)} y1={y(from.y)} x2={x(to.x)} y2={y(to.y)}
              stroke={style.color} strokeDasharray={style.dash} strokeWidth="3" />;
          })}
          {geometry.drains.map((d,index) => <g key={index}><circle cx={x(d.x)} cy={y(d.y)} r="6" fill="#08738a" stroke="white" /><text x={x(d.x)+8} y={y(d.y)-10}>{`Ablauf ${index+1}`}</text></g>)}
          {flows.map((f,index) => <line key={index} x1={x(f.from.x)} y1={y(f.from.y)} x2={x(f.to.x)} y2={y(f.to.y)} stroke="#08738a" markerEnd={`url(#${id}-arrow)`} />)}
          <line x1={x(section.from.x)} y1={y(section.from.y)} x2={x(section.to.x)} y2={y(section.to.y)} stroke="#414b54" strokeDasharray="4 5" />
          <text x={x(section.from.x)+8} y={y(section.from.y)+18}>A</text><text x={x(section.to.x)+8} y={y(section.to.y)+18}>B</text>
          {geometry.crossSection && <><line x1={x(geometry.crossSection.from.x)} y1={y(geometry.crossSection.from.y)} x2={x(geometry.crossSection.to.x)} y2={y(geometry.crossSection.to.y)} stroke="#414b54" strokeDasharray="4 5" /><text x={x(geometry.crossSection.from.x)+8} y={y(geometry.crossSection.from.y)+18}>C</text><text x={x(geometry.crossSection.to.x)+8} y={y(geometry.crossSection.to.y)-10}>D</text></>}
          <line x1={x(0)} y1="305" x2={x(L)} y2="305" stroke="#536e7c" />
          <text x={x(0)+L*scale/2} y="330" textAnchor="middle">{`Länge ${fmt(L)} m`}</text>
          <text x="20" y={y(B/2)} transform={`rotate(-90 20 ${y(B/2)})`} textAnchor="middle">{`Breite ${fmt(B)} m`}</text>
        </g>
      </svg>
      {planLines.length > 0 && <ul aria-label="Linien im Grundriss" style={{ display:'flex', flexWrap:'wrap', gap:'6px 16px', listStyle:'none', padding:0, fontSize:13 }}>
        {planLines.map(({ kind, label, color, dash, length }) => <li key={kind} style={{ display:'inline-flex', alignItems:'center', gap:6 }}>
          <span aria-hidden="true" style={{ width:18, borderTop:`3px ${dash ? 'dashed' : 'solid'} ${color}` }} />
          {label} · {fmt(length)} m
        </li>)}
      </ul>}
      <p style={{ fontSize:13 }}>Die Längen sind im Grundriss gemessen. Pfeile zeigen die lokale Gefällerichtung, Kreise die Abläufe.</p>
    </div>
    <div className="roof-view-panel" style={{ display: view === 'side' ? 'block' : 'none' }}>
      <h4>Seitenansicht / Schnitte</h4>
      {['doppelablauf_laengs','doppelablauf_planar'].includes(geometry.mode) && <p>Der Längsschnitt zeigt beide Tiefpunkte und die Wasserscheide dazwischen. Ablauf 1: x = {fmt(L/4)} m, y = {fmt(B/2)} m; Ablauf 2: x = {fmt(3*L/4)} m, y = {fmt(B/2)} m. Der Querschnitt verläuft quer durch Ablauf 1.</p>}
      {sections.map((cut,index) => {
        const cutLength = Math.hypot(cut.to.x-cut.from.x,cut.to.y-cut.from.y);
        const samples = Array.from({length:101},(_,i) => {const t=i/100;return {t, height:heightAt(geometry,cut.from.x+t*(cut.to.x-cut.from.x),cut.from.y+t*(cut.to.y-cut.from.y))};});
        const cutMax = Math.max(...samples.map(p => p.height));
        const totalHeight = groundMm + startMm + cutMax;
        const plotY = h => 145-(groundMm+startMm+h)/Math.max(totalHeight,1)*100;
        const groundY = 145-groundMm/Math.max(totalHeight,1)*100;
        const points = samples.map(p => `${65+p.t*430},${plotY(p.height)}`).join(' ');
        const onCut = geometry.drains.map((d,i) => {
          const t = ((d.x-cut.from.x)*(cut.to.x-cut.from.x)+(d.y-cut.from.y)*(cut.to.y-cut.from.y))/(cutLength*cutLength);
          const distance = Math.hypot(d.x-cut.from.x-t*(cut.to.x-cut.from.x),d.y-cut.from.y-t*(cut.to.y-cut.from.y));
          return t>=0 && t<=1 && distance<1e-7 ? {i,t,distanceM:t*cutLength,height:heightAt(geometry,d.x,d.y)} : null;
        }).filter(Boolean);
        return <div key={cut.label} className="roof-section-cut" data-cut={cut.label} data-cut-length={cutLength} data-cut-max={cutMax}>
          {cut.title && <p style={{fontWeight:700,fontSize:14,margin:'8px 0'}}>{`Schnitt ${cut.label}: ${cut.title}`}</p>}
          <svg viewBox="0 0 570 200" role="img" aria-labelledby={`${id}-side-${index}`} style={{ width:'100%',display:'block',height:'auto' }}>
          <title id={`${id}-side-${index}`}>{`Schnitt ${cut.label}, Schnitt-Maximum ${fmt(cutMax)} mm`}</title>
          <rect width="570" height="200" fill="white" />
          <g fontFamily="Arial,sans-serif" fontSize="14" fill="#174b64">
            <text x="65" y="22">{`Schnitt ${cut.label} · Höhe überhöht`}</text>
            {groundMm>0 && <rect x="65" y={groundY} width="430" height={145-groundY} fill="#e5dcc5" stroke="#b4aa91" />}
            <polygon points={`65,${groundY} ${points} 495,${groundY}`} fill="#c5e1e7" stroke="#87aeb8" strokeWidth=".7" />
            <line x1="65" y1="145" x2="495" y2="145" stroke="#82939b" />
            <polyline points={points} fill="none" stroke="#08738a" strokeWidth="3" />
            {onCut.map(d => <g key={d.i} data-drain={d.i+1} data-height-mm={d.height}>
              <circle cx={65+d.t*430} cy={plotY(d.height)} r="5" fill="#08738a" stroke="white" />
              <text x={65+d.t*430} y={plotY(d.height)-12} textAnchor={d.t<.05?'start':d.t>.95?'end':'middle'}>{`Ablauf ${d.i+1}`}</text>
              {d.t>.03 && d.t<.97 && <text x={65+d.t*430} y="166" textAnchor="middle">{`${fmt(d.distanceM)} m`}</text>}
            </g>)}
            <text x="65" y="166">{cut.label.split('–')[0]}</text><text x="495" y="166" textAnchor="end">{cut.label.split('–')[1]}</text>
            <text x="280" y="188" textAnchor="middle">{`Schnittlänge ${fmt(cutLength)} m · Schnitt-Maximum ${fmt(cutMax)} mm`}</text>
          </g>
        </svg>{layers?.taperLabel && <p style={{fontSize:13,margin:'4px 0'}}>{layers.groundLabel && `Grunddämmung ${layers.groundLabel} · `}Gefälledämmung {layers.taperLabel}</p>}<p style={{fontSize:13,margin:'4px 0 16px'}}>Schnittlänge {fmt(cutLength)} m · zusätzliche Höhe bis {fmt(cutMax)} mm. Grunddämmung {fmt(groundMm)} mm + Anfangsdicke {fmt(startMm)} mm; Gesamtdicke im Schnitt bis {fmt(totalHeight)} mm.</p></div>;
      })}
      <p style={{ fontSize:13 }}>Bezugshöhe für die zusätzlichen Höhen: {fmt(geometry.baseThicknessMm)} mm aus Grunddämmung und Anfangsdicke. Gesamtdach: maximal {fmt(riseMm)} mm zusätzliche Höhe. Beige = Grunddämmung, Blau = Anfangsdicke plus örtlicher Gefälleaufbau. Die Schichtdarstellung ist schematisch und in der Höhe überhöht; Werkstufen und Zuschnitte benötigen einen konkreten Produkt-Verlegeplan.</p>
    </div>
    <div className="roof-view-panel" style={{ display: view === '3d' ? 'block' : 'none' }}>
      <h4>3D-Ansicht</h4><RoofThreeD geometry={geometry} heightAt={heightAt} />
    </div>
    <p><strong>Geometrische Vorplanung – kein Verlege-/Entwässerungsnachweis.</strong> {isCricket ? 'Dachreiter auf einer symmetrischen Kehle zwischen gleich hoch liegenden Abläufen; zusätzliche Keilneigungen und tatsächliches Oberflächengefälle sind getrennt ausgewiesen.' : isPlanar ? 'Ebene Gefälleflächen mit geraden Kehlen und Graten. Die Kehlneigung unterscheidet sich von der Neigung der einzelnen Fläche. Hindernisse und produktspezifische Plattenverlegung sind nicht enthalten.' : 'Idealisierte Dachgeometrie; Hindernisse und produktspezifische Plattenverlegung sind nicht enthalten.'}</p>
    <button type="button" className="btn btn-secondary calculator-no-print" onClick={downloadDxf} style={{ minHeight:44,padding:'10px 14px',border:'1px solid #b5cbd2',borderRadius:8 }}>Dachskizze als DXF herunterladen</button>
    <p style={{ fontSize:13 }}>{hasFaces ? 'DXF mit räumlichen Gefälleflächen und Höhen in Millimetern.' : '2D-DXF mit Umriss, Abläufen beziehungsweise First und Maßangaben in Millimetern.'} Kein produktspezifischer Plattenplan.</p>
    <style>{`@media print {.roof-view-panel {display:block!important;break-inside:avoid;}.roof-view-panel h4 {font-size:12pt;font-weight:700;}.roof-geometry-preview {break-inside:auto;}}`}</style>
  </section>;
}
