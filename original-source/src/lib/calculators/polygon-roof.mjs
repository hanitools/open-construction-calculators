/** Exact planar Vorplanung on a rectangle or one-reflex-vertex orthogonal L.
 * Heights exclude the constant base+start layers. No hydraulic/manufacturer proof.
 */
import { POLYGON_ROOF_EPS as E, roofNumber, polygonSignedArea, validateOrthogonalRoofPolygon, pointInRoofPolygon, pointOnRoofSegment, roofSegmentInside, clipRoofSegment, roofSegmentParameters } from './polygon-roof-domain.mjs';
import { roofDxfDocument } from './roof-geometry.mjs';
export { createRectangularRoofPolygon, createLRoofPolygon, validateOrthogonalRoofPolygon, pointInRoofPolygon, roofSegmentInside } from './polygon-roof-domain.mjs';
const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const at = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const evaluate = (plane, p) => plane.a * p.x + plane.b * p.y + plane.c;
const centroid = polygon => ({ x: polygon.reduce((s, p) => s + p.x, 0) / polygon.length, y: polygon.reduce((s, p) => s + p.y, 0) / polygon.length });
const validPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);
function tidy(polygon) {
  return polygon.filter((p, i) => Math.hypot(p.x - polygon[(i + polygon.length - 1) % polygon.length].x, p.y - polygon[(i + polygon.length - 1) % polygon.length].y) > E);
}
/** Clip a convex polygon by a*x+b*y+c <= 0. */
function clip(polygon, plane) {
  if (!polygon.length) return [];
  const out = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], ha = evaluate(plane, a), hb = evaluate(plane, b);
    if (ha <= 0) out.push(a);
    if ((ha < 0 && hb > 0) || (ha > 0 && hb < 0)) out.push(at(a, b, ha / (ha - hb)));
  }
  const result = tidy(out);
  return result.length >= 3 && polygonSignedArea(result) > 1e-12 ? result : [];
}
function insideDistance(model, a, b) {
  if (roofSegmentInside(model.polygon, a, b)) return distance(a, b);
  const c = model.reflexVertices[0];
  return c ? distance(a, c) + distance(c, b) : Infinity;
}
function winningRoute(model, p) {
  let winner = null;
  for (const d of model.drains) {
    const direct = roofSegmentInside(model.polygon, p, d);
    const c = model.reflexVertices[0];
    const runM = direct ? distance(p, d) : distance(p, c) + distance(c, d);
    const heightMm = d.offsetMm + 10 * model.slope * runM;
    if (!winner || heightMm < winner.heightMm - 1e-9) winner = { drainId: d.id, heightMm, runM, points: direct ? [p, d] : [p, c, d] };
  }
  return winner;
}
export function polygonRoofHeightMmAt(model, x, y) {
  if (!model?.valid || !pointInRoofPolygon(model.polygon, x, y)) return null;
  return winningRoute(model, { x, y }).heightMm;
}
function sourcePlanes(source, k) {
  return [{ a: k, b: 0, c: source.offsetMm - k * source.x }, { a: -k, b: 0, c: source.offsetMm + k * source.x }, { a: 0, b: k, c: source.offsetMm - k * source.y }, { a: 0, b: -k, c: source.offsetMm + k * source.y }];
}
function buildFacets(model) {
  const xs = [...new Set(model.polygon.map(p => p.x))].sort((a, b) => a - b), ys = [...new Set(model.polygon.map(p => p.y))].sort((a, b) => a - b);
  let cells = [];
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    if (pointInRoofPolygon(model.polygon, (xs[i - 1] + xs[i]) / 2, (ys[j - 1] + ys[j]) / 2)) cells.push([{ x: xs[i - 1], y: ys[j - 1] }, { x: xs[i], y: ys[j - 1] }, { x: xs[i], y: ys[j] }, { x: xs[i - 1], y: ys[j] }]);
  }
  const k = 10 * model.slope, sources = model.drains.map(d => ({ ...d })), c = model.reflexVertices[0];
  if (c) sources.push({ ...c, id: '__reflex__', offsetMm: Math.min(...model.drains.map(d => d.offsetMm + k * distance(d, c))), reflex: true });
  const splits = [];
  for (const s of sources) {
    splits.push({ a: 1, b: -1, c: s.y - s.x }, { a: 1, b: 1, c: -s.x - s.y });
    if (c && !s.reflex && distance(c, s) > E) {
      const norm = Math.hypot(c.x - s.x, c.y - s.y), a = (c.y - s.y) / norm, b = (s.x - c.x) / norm;
      splits.push({ a, b, c: -a * s.x - b * s.y });
    }
  }
  for (const plane of splits) {
    const next = [];
    for (const polygon of cells) {
      const values = polygon.map(p => evaluate(plane, p));
      if (Math.min(...values) >= -E || Math.max(...values) <= E) { next.push(polygon); continue; }
      const a = clip(polygon, plane), b = clip(polygon, { a: -plane.a, b: -plane.b, c: -plane.c });
      if (a.length) next.push(a); if (b.length) next.push(b);
    }
    cells = next;
    if (cells.length > 5000) throw new RangeError('Geometrie überschreitet die unterstützte Komplexität.');
  }
  const facets = [];
  for (const cell of cells) {
    const mid = centroid(cell), planes = [];
    for (const source of sources) {
      if (!source.reflex && !roofSegmentInside(model.polygon, mid, source)) continue;
      const plane = sourcePlanes(source, k).reduce((best, p) => evaluate(p, mid) > evaluate(best, mid) ? p : best);
      if (!planes.some(p => Math.abs(p.a - plane.a) < E && Math.abs(p.b - plane.b) < E && Math.abs(p.c - plane.c) < E)) planes.push({ ...plane, sourceId: source.id });
    }
    for (const plane of planes) {
      let polygon = cell;
      for (const other of planes) {
        if (other === plane) continue;
        polygon = clip(polygon, { a: plane.a - other.a, b: plane.b - other.b, c: plane.c - other.c });
        if (!polygon.length) break;
      }
      if (!polygon.length) continue;
      facets.push({ plane, polygon: polygon.map(p => ({ ...p, heightMm: evaluate(plane, p) })), areaM2: polygonSignedArea(polygon) });
    }
  }
  if (facets.length > 8000) throw new RangeError('Geometrie überschreitet die unterstützte Komplexität.');
  return facets;
}
/** Split collinear facet edges at every endpoint (handles T junctions). */
function buildTopology(model) {
  const groups = [], edges = [];
  for (const facet of model.facets) for (let i = 0; i < facet.polygon.length; i++) {
    const p = facet.polygon[i], q = facet.polygon[(i + 1) % facet.polygon.length];
    edges.push({ p, q, facet, len: Math.hypot(q.x - p.x, q.y - p.y) });
  }
  // Long edges establish stable supporting lines before tiny intersection edges.
  for (const { p, q, facet, len } of edges.sort((a, b) => b.len - a.len)) {
    if (len < E) continue;
    let ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
    const forward = ux > E || (Math.abs(ux) <= E && uy > 0);
    if (!forward) { ux = -ux; uy = -uy; }
    const nx = -uy, ny = ux, c = nx * p.x + ny * p.y;
    let group = groups.find(g => Math.abs(g.ux * uy - g.uy * ux) < 1e-7 && Math.abs(g.nx * p.x + g.ny * p.y - g.c) < E && Math.abs(g.nx * q.x + g.ny * q.y - g.c) < E);
    if (!group) { group = { ux, uy, nx, ny, c, edges: [] }; groups.push(group); }
    const t1 = group.ux * p.x + group.uy * p.y, t2 = group.ux * q.x + group.uy * q.y;
    group.edges.push({ lo: Math.min(t1, t2), hi: Math.max(t1, t2), side: forward ? 'left' : 'right', plane: facet.plane });
  }
  const lines = [], boundarySegments = [];
  for (const g of groups) {
    const ts = g.edges.flatMap(e => [e.lo, e.hi]).sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1] > E);
    const point = t => ({ x: g.ux * t + g.nx * g.c, y: g.uy * t + g.ny * g.c });
    for (let i = 1; i < ts.length; i++) {
      const mid = (ts[i - 1] + ts[i]) / 2, covering = g.edges.filter(e => e.lo < mid + E && e.hi > mid - E);
      if (!covering.length) continue;
      const left = covering.find(e => e.side === 'left'), right = covering.find(e => e.side === 'right');
      const plane = (left || right).plane;
      const from = point(ts[i - 1]), to = point(ts[i]); from.heightMm = evaluate(plane, from); to.heightMm = evaluate(plane, to);
      if (!left || !right) {
        const p = point(mid);
        if (!model.polygon.some((a, j) => pointOnRoofSegment(p, a, model.polygon[(j + 1) % model.polygon.length]))) throw new RangeError('Interne Flächenlücke erkannt; Geometrie nicht freigegeben.');
        boundarySegments.push({ from, to });
      } else {
        if (Math.abs(left.plane.a - right.plane.a) < E && Math.abs(left.plane.b - right.plane.b) < E) continue;
        const bend = (left.plane.a - right.plane.a) * g.nx + (left.plane.b - right.plane.b) * g.ny;
        lines.push({ kind: bend > 0 ? 'valley' : 'ridge', from, to, slopePercent: Math.abs(to.heightMm - from.heightMm) / (10 * (ts[i] - ts[i - 1])) });
      }
    }
  }
  return { lines, boundarySegments };
}
export function computePolygonRoof({ polygon, drains, slope = 2, baseThicknessMm = 80, startThicknessMm = 30, maxThicknessMm = null } = {}) {
  const domain = validateOrthogonalRoofPolygon(polygon);
  if (!domain.valid) return { ...domain, warnings: [] };
  const errors = [], warnings = ['Geometrische Vorplanung: keine hydraulische Bemessung und kein Hersteller-Verlegeplan.'];
  if (domain.shape === 'unsupported') errors.push('Der exakte Flächensolver unterstützt derzeit Rechtecke und L-Grundrisse mit einer konkaven Ecke; T-/U-Formen sind noch nicht unterstützt.');
  const p = roofNumber(slope), ground = roofNumber(baseThicknessMm), start = roofNumber(startThicknessMm), limit = maxThicknessMm == null || maxThicknessMm === '' ? null : roofNumber(maxThicknessMm);
  if (!Number.isFinite(p) || p < .5 || p > 10) errors.push('Gefälle muss zwischen 0,5 und 10 % liegen.');
  if (![ground, start].every(n => Number.isFinite(n) && n >= 0 && n <= 1000)) errors.push('Grund- und Anfangsdicke müssen jeweils zwischen 0 und 1000 mm liegen.');
  if (limit !== null && (!Number.isFinite(limit) || limit <= 0 || limit > 20000)) errors.push('Maximaler Gesamtaufbau muss zwischen 0 und 20.000 mm liegen oder leer bleiben.');
  if (!Array.isArray(drains) || drains.length < 1 || drains.length > 4) errors.push('Bitte 1 bis 4 Abläufe festlegen.');
  const ds = Array.isArray(drains) ? drains.slice(0, 4).map((d, i) => ({ id: String(d?.id ?? `D${i + 1}`), x: roofNumber(d?.x) - domain.origin.x, y: roofNumber(d?.y) - domain.origin.y, offsetMm: roofNumber(d?.offsetMm === undefined ? 0 : d.offsetMm) })) : [];
  for (const d of ds) {
    if (!d.id || d.id.length > 64 || /[\x00-\x1f]/.test(d.id)) errors.push('Ablauf-ID muss 1 bis 64 druckbare Zeichen haben.');
    if (!pointInRoofPolygon(domain.polygon, d.x, d.y)) errors.push(`Ablauf ${d.id} liegt außerhalb der tatsächlichen Dachfläche.`);
    if (!Number.isFinite(d.offsetMm) || d.offsetMm < 0 || d.offsetMm > 1000) errors.push(`Anschlusshöhe von ${d.id} muss zwischen 0 und 1000 mm über Grund+Anfang liegen.`);
    if (domain.polygon.some((a, i) => pointOnRoofSegment(d, a, domain.polygon[(i + 1) % domain.polygon.length]))) warnings.push(`Ablauf ${d.id} liegt auf dem Dachrand; Anschluss konstruktiv prüfen.`);
  }
  if (new Set(ds.map(d => d.id)).size !== ds.length) errors.push('Ablauf-IDs müssen eindeutig sein.');
  if (errors.length) return { valid: false, errors, warnings };
  ds.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const model = { ...domain, kind: 'polygon-planar', mode: 'polygon_planar_v1', label: domain.shape === 'l' ? 'L-Dach – ebene Gefälleflächen mit innenliegenden Wegen' : 'Rechteck – ebene Gefälleflächen mit freien Abläufen', version: 'polygon-planar-v1', slope: p, baseThicknessMm: ground + start, layers: { baseThicknessMm: ground, startThicknessMm: start }, requestedMaxThicknessMm: limit, drains: ds.map(d => ({ ...d, datumMm: ground + start + d.offsetMm })), warnings };
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
    const run = insideDistance(model, ds[i], ds[j]);
    if (run < .001) errors.push(`Abläufe ${ds[i].id} und ${ds[j].id} liegen weniger als 1 mm auseinander.`);
    else if (Math.abs(ds[i].offsetMm - ds[j].offsetMm) >= 10 * p * run - 1e-7) errors.push(`Anschlusshöhen ${ds[i].id}/${ds[j].id}: Der höhere Ablauf wäre kein eigener Tiefpunkt. Höhenunterschied muss kleiner als ${(10 * p * run).toFixed(3)} mm sein.`);
  }
  if (errors.length) return { valid: false, errors, warnings };
  try {
    model.facets = buildFacets(model);
    model.surfaceTriangles = model.facets.flatMap(f => f.polygon.slice(1, -1).map((v, i) => [f.polygon[0], v, f.polygon[i + 2]]).filter(t => polygonSignedArea(t) > 1e-12));
    const area = model.surfaceTriangles.reduce((sum, t) => sum + polygonSignedArea(t), 0);
    if (Math.abs(area - model.areaM2) > Math.max(1e-7, model.areaM2 * 1e-8)) throw new RangeError('Flächenabdeckung nicht vollständig; Geometrie nicht freigegeben.');
    Object.assign(model, buildTopology(model));
    model.riseVolumeM3 = model.surfaceTriangles.reduce((sum, t) => sum + polygonSignedArea(t) * t.reduce((s, v) => s + v.heightMm, 0) / 3000, 0);
    model.meanRiseMm = 1000 * model.riseVolumeM3 / model.areaM2;
    model.minRiseMm = Math.min(...model.drains.map(d => d.offsetMm));
    model.riseMm = model.maxRiseMm = model.surfaceTriangles.reduce((max, t) => Math.max(max, ...t.map(v => v.heightMm)), 0);
    model.maxThicknessMm = model.baseThicknessMm + model.riseMm;
    model.minThicknessMm = model.baseThicknessMm + model.minRiseMm;
    model.totalVolumeM3 = model.areaM2 * model.baseThicknessMm / 1000 + model.riseVolumeM3;
    if (limit !== null && model.maxThicknessMm > limit + 1e-7) return { valid: false, errors: [`Maximaler Aufbau überschritten: erforderlich ${model.maxThicknessMm.toFixed(2)} mm, erlaubt ${limit.toFixed(2)} mm.`], warnings, requiredMaxThicknessMm: model.maxThicknessMm };
    if (model.shape === 'l') warnings.push('Das ideale L-Modell kann Wasserwege über die konkave Dachkante führen. Rand-/Attikaanschluss und lokale Kehle konstruktiv prüfen; keine Hindernisse modelliert.');
    model.section = { from: { x: 0, y: ds[0].y }, to: { x: model.length, y: ds[0].y }, title: 'Längsschnitt durch Ablauf 1' };
    model.crossSection = { from: { x: ds[0].x, y: 0 }, to: { x: ds[0].x, y: model.width }, title: 'Querschnitt durch Ablauf 1' };
    model.heightAt = (x, y) => polygonRoofHeightMmAt(model, x, y);
    model.validation = { areaCoverageM2: area, unwantedLocalMinima: 0, method: 'intrinsic-linf-distance-with-strict-drain-potentials', boundaryRoutingPossible: model.shape === 'l', hydraulicProof: false };
    return model;
  } catch (error) {
    return { valid: false, errors: [error instanceof Error ? error.message : 'Geometrie konnte nicht berechnet werden.'], warnings };
  }
}
export function tracePolygonRoofDrainagePath(model, point) {
  if (!model?.valid || !validPoint(point) || !pointInRoofPolygon(model.polygon, point.x, point.y)) return { valid: false, errors: ['Startpunkt liegt nicht auf einer gültigen Dachfläche.'], points: [], warnings: [] };
  const route = winningRoute(model, point), points = route.points.filter((p, i, all) => !i || distance(p, all[i - 1]) > E).map(p => ({ x: p.x, y: p.y, heightMm: polygonRoofHeightMmAt(model, p.x, p.y) }));
  const warnings = [];
  if (points.some(p => model.polygon.some((a, i) => pointOnRoofSegment(p, a, model.polygon[(i + 1) % model.polygon.length])))) warnings.push('Weg berührt den Dachrand; Anschluss und Attika prüfen.');
  return { valid: true, errors: [], drainId: route.drainId, points, intrinsicRunM: route.runM, lengthM: points.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0), warnings, geometricOnly: true };
}
export function samplePolygonRoofCut(model, { from, to, samples = 60 } = {}) {
  const fail = message => ({ valid: false, errors: [message], segments: [] });
  if (!model?.valid || !validPoint(from) || !validPoint(to)) return fail('Schnitt benötigt gültige Koordinaten und ein gültiges Dach.');
  const lengthM = Math.hypot(to.x - from.x, to.y - from.y);
  if (!Number.isFinite(lengthM) || lengthM < .001 || lengthM > 1000) return fail('Schnittlänge muss zwischen 1 mm und 1000 m liegen.');
  const count = Number.isInteger(samples) ? Math.min(500, Math.max(2, samples)) : 60;
  const intervals = clipRoofSegment(model.polygon, from, to);
  if (!intervals.length) return fail('Schnitt schneidet die Dachfläche nicht.');
  const breaks = model.facets.flatMap(f => roofSegmentParameters(f.polygon, from, to));
  const segments = intervals.map(([lo, hi]) => {
    const ts = [lo, hi, ...breaks.filter(t => t > lo && t < hi), ...Array.from({ length: count - 1 }, (_, i) => lo + (hi - lo) * (i + 1) / count)].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > E);
    const values = ts.map(t => { const p = at(from, to, t), heightMm = polygonRoofHeightMmAt(model, p.x, p.y); return { ...p, t, distanceM: t * lengthM, heightMm, totalThicknessMm: model.baseThicknessMm + heightMm }; });
    return { from: at(from, to, lo), to: at(from, to, hi), tStart: lo, tEnd: hi, lengthM: (hi - lo) * lengthM, samples: values, minHeightMm: Math.min(...values.map(v => v.heightMm)), maxHeightMm: Math.max(...values.map(v => v.heightMm)) };
  });
  return { valid: true, errors: [], from, to, lengthM, insideLengthM: segments.reduce((s, v) => s + v.lengthM, 0), minHeightMm: Math.min(...segments.map(s => s.minHeightMm)), maxHeightMm: Math.max(...segments.map(s => s.maxHeightMm)), segments };
}
/** Generic exact height-band areas. Not product pieces, stages, packages or a U-value. */
export function estimatePolygonRoofBands(model, { stepMm = 20 } = {}) {
  const step = roofNumber(stepMm);
  if (!model?.valid || !Number.isFinite(step) || step <= 0 || step > 1000) return { valid: false, errors: ['Höhenbandschritt muss größer 0 und höchstens 1000 mm sein.'], bands: [] };
  const count = Math.max(1, Math.ceil((model.riseMm - model.minRiseMm) / step - 1e-10));
  if (count > 180) return { valid: false, errors: ['Höchstens 180 Höhenbänder unterstützt; Schritt vergrößern.'], bands: [] };
  const bands = Array.from({ length: count }, (_, i) => {
    const lowerMm = model.minRiseMm + i * step, upperMm = Math.min(model.riseMm, lowerMm + step); let areaM2 = 0, riseVolumeM3 = 0;
    for (const f of model.facets) {
      let poly = clip(f.polygon, { a: -f.plane.a, b: -f.plane.b, c: lowerMm - f.plane.c });
      poly = clip(poly, { a: f.plane.a, b: f.plane.b, c: f.plane.c - upperMm });
      if (!poly.length) continue;
      areaM2 += polygonSignedArea(poly);
      for (let j = 1; j + 1 < poly.length; j++) { const tri = [poly[0], poly[j], poly[j + 1]]; riseVolumeM3 += polygonSignedArea(tri) * tri.reduce((s, p) => s + evaluate(f.plane, p), 0) / 3000; }
    }
    return { lowerMm, upperMm, areaM2, riseVolumeM3, totalVolumeM3: riseVolumeM3 + areaM2 * model.baseThicknessMm / 1000 };
  });
  return { valid: true, errors: [], bands, areaM2: model.areaM2, riseVolumeM3: model.riseVolumeM3, totalVolumeM3: model.totalVolumeM3 };
}
export function polygonRoofDxf(model) {
  if (!model?.valid || model.kind !== 'polygon-planar') throw new RangeError('Keine gültige Polygongeometrie zum Exportieren.');
  const mm = p => ({ x: 1000 * p.x, y: 1000 * p.y, z: model.baseThicknessMm + (p.heightMm ?? polygonRoofHeightMmAt(model, p.x, p.y)) });
  return roofDxfDocument({
    lines: [...model.boundarySegments.map(s => ({ ...s, layer: 'ROOF' })), ...model.lines.map(s => ({ ...s, layer: s.kind.toUpperCase() }))].map(s => ({ from: mm(s.from), to: mm(s.to), layer: s.layer })),
    circles: model.drains.map(d => ({ center: mm(d), radius: 100, layer: 'DRAIN' })),
    faces: model.surfaceTriangles.map(t => ({ points: t.map(mm), layer: 'FINISHED_SURFACE' })),
    annotations: [{ position: { x: 0, y: model.width * 1000 + 350 }, value: 'Hani Tools - Polygon roof geometric preplan; mm; local XY origin; no hydraulic/manufacturer proof' }, { position: { x: 0, y: model.width * 1000 + 650 }, value: `Base + start ${model.baseThicknessMm} mm; area ${model.areaM2.toFixed(3)} m2; slope ${model.slope} percent; source origin ${model.origin.x},${model.origin.y} m` }],
  });
}
