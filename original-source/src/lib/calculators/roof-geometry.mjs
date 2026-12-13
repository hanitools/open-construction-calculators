/** Conceptual rectangular roof coordinates in metres: x=length, y=width; front y=0. */
export const ROOF_GEOMETRY_MODES = ['punkt', 'punkt_planar', 'doppelablauf_planar', 'schweineruecken_quer', 'schweineruecken_laengs', 'doppelablauf_laengs', 'linie_vorne', 'linie_hinten', 'linie_mittig'];
export function computeRoofGeometry({ length, width, slope, mode, baseThicknessMm = 0 } = {}) {
  const numeric = value => typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
  const values = { length: numeric(length), width: numeric(width), slope: numeric(slope), baseThicknessMm: numeric(baseThicknessMm) };
  const errors = [];
  for (const key of ['length', 'width']) if (!Number.isFinite(values[key]) || values[key] < 0.5 || values[key] > 100) errors.push(`${key === 'length' ? 'Länge' : 'Breite'} muss zwischen 0,5 und 100 m liegen.`);
  if (!Number.isFinite(values.slope) || values.slope < 0.5 || values.slope > 10) errors.push('Gefälle muss zwischen 0,5 und 10 % liegen.');
  if (!Number.isFinite(values.baseThicknessMm) || values.baseThicknessMm < 0 || values.baseThicknessMm > 1000) errors.push('Grunddicke muss zwischen 0 und 1000 mm liegen.');
  if (!ROOF_GEOMETRY_MODES.includes(mode)) errors.push('Bitte eine unterstützte Dachform wählen.');
  if (errors.length) return { valid: false, errors, mode };
  const { length: L, width: B } = values;
  const model = { valid: true, errors: [], ...values, mode, areaM2: L * B, drains: [], lines: [] };
  if (mode === 'punkt_planar' || mode === 'doppelablauf_planar') {
    addPlanarRoof(model);
  } else if (mode === 'punkt') {
    model.drains = [{ x: 0, y: 0 }]; model.maxRunM = Math.hypot(L, B);
    model.label = 'Punktablauf vorne links – idealisierte radiale Neigung';
    model.section = { from: { x: 0, y: 0 }, to: { x: L, y: B } };
  } else if (mode === 'doppelablauf_laengs') {
    model.drains = [{ x: L / 4, y: B / 2 }, { x: 3 * L / 4, y: B / 2 }];
    model.maxRunM = Math.hypot(L / 4, B / 2);
    model.label = 'Zwei Punktabläufe – idealisierte Neigung zum nächstgelegenen Ablauf';
    // Show both low points and the intervening watershed, not an isolated diagonal ramp.
    model.section = { from: { x: 0, y: B / 2 }, to: { x: L, y: B / 2 }, title: 'Längsschnitt durch beide Abläufe' };
    model.crossSection = { from: { x: L / 4, y: 0 }, to: { x: L / 4, y: B }, title: 'Querschnitt durch Ablauf 1' };
    model.lines = [{ kind: 'ridge', from: { x: L / 2, y: 0 }, to: { x: L / 2, y: B } }];
  } else if (mode === 'linie_mittig') {
    const mid = B / 2;
    model.kind = 'linear-valley';
    model.maxRunM = mid;
    model.label = 'Mittige Längskehle – Gefälle von beiden Dachkanten zur Mitte';
    model.lines = [{ kind: 'valley', from: { x: 0, y: mid }, to: { x: L, y: mid } }];
    model.section = { from: { x: L / 2, y: 0 }, to: { x: L / 2, y: B }, title: 'Querschnitt durch die mittige Kehle' };
    model.crossSection = { ...model.lines[0], title: 'Längsschnitt entlang der Kehle' };
    model.surfaceTriangles = [];
    for (const [lowY, highY] of [[0, mid], [mid, B]]) {
      const a = { x: 0, y: lowY }, b = { x: L, y: lowY };
      const c = { x: L, y: highY }, d = { x: 0, y: highY };
      model.surfaceTriangles.push([a, b, c], [a, c, d]);
    }
    model.boundarySegments = rectangularBoundarySegments(model);
  } else if (mode === 'schweineruecken_quer') {
    model.maxRunM = B / 2; model.label = 'First mittig längs, parallel zur Länge (x)';
    model.lines = [{ kind: 'ridge', from: { x: 0, y: B / 2 }, to: { x: L, y: B / 2 } }];
    model.section = { from: { x: L / 2, y: 0 }, to: { x: L / 2, y: B } };
  } else if (mode === 'schweineruecken_laengs') {
    model.maxRunM = L / 2; model.label = 'First mittig quer, parallel zur Breite (y)';
    model.lines = [{ kind: 'ridge', from: { x: L / 2, y: 0 }, to: { x: L / 2, y: B } }];
    model.section = { from: { x: 0, y: B / 2 }, to: { x: L, y: B / 2 } };
  } else {
    const front = mode === 'linie_vorne'; model.maxRunM = B;
    model.label = `Linienentwässerung ${front ? 'vorne (y = 0)' : 'hinten (y = Breite)'}`;
    model.lines = [{ kind: 'drain', from: { x: 0, y: front ? 0 : B }, to: { x: L, y: front ? 0 : B } }];
    model.section = { from: { x: L / 2, y: front ? 0 : B }, to: { x: L / 2, y: front ? B : 0 } };
  }
  model.riseMm = model.maxRunM * values.slope * 10;
  return model;
}
/** Exact planar facets. A quarter-rectangle splits at the crease u=v. */
function planarQuarterTriangles(origin, a, b, sx, sy, slope) {
  const O = [0, 0], D = [Math.min(a, b), Math.min(a, b)];
  const local = a === b
    ? [[O, [a, 0], D], [O, D, [0, b]]]
    : a < b
      ? [[O, [a, 0], D], [O, D, [0, b]], [D, [a, b], [0, b]]]
      : [[O, [a, 0], [a, b]], [O, [a, b], D], [O, D, [0, b]]];
  return local.map(triangle => {
    const points = triangle.map(([u, v]) => ({ x: origin.x + sx * u, y: origin.y + sy * v, heightMm: 10 * slope * Math.max(u, v) }));
    // Use consistent upward-facing winding for CAD and future mesh consumers.
    if ((points[1].x - points[0].x) * (points[2].y - points[0].y) - (points[1].y - points[0].y) * (points[2].x - points[0].x) < 0) [points[1], points[2]] = [points[2], points[1]];
    return points;
  });
}

function addPlanarRoof(model) {
  const { length: L, width: B, slope } = model;
  const twin = model.mode === 'doppelablauf_planar';
  const a = twin ? L / 4 : L, b = twin ? B / 2 : B;
  const m = Math.min(a, b), M = Math.max(a, b);
  model.kind = 'planar';
  model.maxRunM = M;
  model.meanRiseMm = 10 * slope * (M / 2 + m * m / (6 * M));
  model.riseVolumeM3 = model.areaM2 * model.meanRiseMm / 1000;
  model.valleySlopePercent = slope / Math.SQRT2;
  model.drains = twin ? [{ x: L / 4, y: B / 2 }, { x: 3 * L / 4, y: B / 2 }] : [{ x: 0, y: 0 }];
  model.label = twin ? 'Zwei Punktabläufe – ebene Gefälleflächen mit 45°-Kehlen' : 'Punktablauf vorne links – ebene Gefälleflächen mit 45°-Kehle';
  model.surfaceTriangles = [];
  for (const d of model.drains) for (const sx of twin ? [-1, 1] : [1]) for (const sy of twin ? [-1, 1] : [1]) {
    model.surfaceTriangles.push(...planarQuarterTriangles(d, a, b, sx, sy, slope));
    model.lines.push({ kind: 'valley', from: { ...d }, to: { x: d.x + sx * m, y: d.y + sy * m } });
  }
  if (twin) {
    model.lines.push({ kind: 'ridge', from: { x: L / 2, y: B / 2 - m }, to: { x: L / 2, y: B / 2 + m } });
    model.section = { from: { x: 0, y: B / 2 }, to: { x: L, y: B / 2 }, title: 'Längsschnitt durch beide Abläufe' };
    model.crossSection = { from: { x: L / 4, y: 0 }, to: { x: L / 4, y: B }, title: 'Querschnitt durch Ablauf 1' };
  } else {
    model.section = { from: { x: 0, y: 0 }, to: { x: m, y: m }, title: 'Schnitt entlang der 45°-Kehle' };
    model.crossSection = { from: { x: 0, y: 0 }, to: L >= B ? { x: L, y: 0 } : { x: 0, y: B }, title: 'Gefälleschnitt entlang der längeren Dachkante' };
  }
  // Snap only floating-point construction noise at the rectangle boundary.
  const tolerance = 16 * Number.EPSILON * Math.max(1, L, B);
  for (const p of [...model.surfaceTriangles.flat(), ...model.lines.flatMap(l => [l.from, l.to])]) {
    if (Math.abs(p.x) < tolerance) p.x = 0; else if (Math.abs(p.x - L) < tolerance) p.x = L;
    if (Math.abs(p.y) < tolerance) p.y = 0; else if (Math.abs(p.y - B) < tolerance) p.y = B;
  }
  // Exact boundary segments include every height break; useful for side walls.
  model.boundarySegments = rectangularBoundarySegments(model);
}

function rectangularBoundarySegments(model) {
  const { length: L, width: B } = model;
  const segments = [];
  for (const triangle of model.surfaceTriangles) for (let i = 0; i < 3; i++) {
    const from = triangle[i], to = triangle[(i + 1) % 3];
    if ((from.x === 0 && to.x === 0) || (from.x === L && to.x === L) || (from.y === 0 && to.y === 0) || (from.y === B && to.y === B)) segments.push({ from, to });
  }
  return segments;
}
/** Rise only (mm), excludes baseThicknessMm. Throws for invalid/out-of-bounds sample coordinates. */
export function roofHeightMmAt(model, xM, yM) {
  const tolerance = 16 * Number.EPSILON * Math.max(1, model?.length || 0, model?.width || 0);
  if (!model?.valid || !ROOF_GEOMETRY_MODES.includes(model.mode) || !Number.isFinite(xM) || !Number.isFinite(yM) || xM < -tolerance || yM < -tolerance || xM > model.length + tolerance || yM > model.width + tolerance) throw new RangeError('Ungültiger Dachpunkt.');
  xM = Math.max(0, Math.min(model.length, xM)); yM = Math.max(0, Math.min(model.width, yM));
  let run;
  switch (model.mode) {
    case 'punkt_planar': run = Math.max(xM, yM); break;
    case 'doppelablauf_planar': run = Math.max(Math.min(...model.drains.map(d => Math.abs(xM - d.x))), Math.abs(yM - model.width / 2)); break;
    case 'punkt': run = Math.hypot(xM, yM); break;
    case 'doppelablauf_laengs': run = Math.min(...model.drains.map(d => Math.hypot(xM - d.x, yM - d.y))); break;
    case 'schweineruecken_quer': run = Math.min(yM, model.width - yM); break;
    case 'schweineruecken_laengs': run = Math.min(xM, model.length - xM); break;
    case 'linie_vorne': run = yM; break;
    case 'linie_hinten': run = model.width - yM; break;
    case 'linie_mittig': run = Math.abs(yM - model.width / 2); break;
    default: throw new RangeError('Unbekannte Dachform.');
  }
  return run * model.slope * 10;
}
/** Minimal DXF 2000 document. Coordinates and heights are millimetres. */
export function roofDxfDocument({ lines = [], circles = [], faces = [], annotations = [] } = {}) {
  const pairs = [], bounds = [];
  const add = (...args) => pairs.push(...args.map(String));
  const num = n => { if (!Number.isFinite(n)) throw new RangeError('Ungültige CAD-Koordinate.'); return Number(n.toFixed(6)); };
  const point = p => { const result = { x: num(p.x), y: num(p.y), z: num(p.z ?? 0) }; bounds.push(result); return result; };
  const lineData = lines.map(l => ({ ...l, from: point(l.from), to: point(l.to) }));
  const circleData = circles.map(c => {
    const center = point(c.center), radius = num(c.radius);
    if (radius <= 0) throw new RangeError('Ungültiger CAD-Radius.');
    point({ x: center.x - radius, y: center.y - radius, z: center.z }); point({ x: center.x + radius, y: center.y + radius, z: center.z });
    return { ...c, center, radius };
  });
  const faceData = faces.map(f => ({ ...f, points: f.points.map(point) }));
  const textData = annotations.map(t => {
    const position = point(t.position), height = num(t.height ?? 120);
    const value = String(t.value).replace(/[^\x20-\x7E]/g, '?');
    // Conservative text bounding box also includes descenders below the baseline.
    point({ x: position.x, y: position.y - height * .3, z: position.z });
    point({ x: position.x + value.length * height, y: position.y + height * 1.3, z: position.z });
    return { ...t, position, height, value };
  });
  const layers = [...new Set(['0', ...lineData.map(e => e.layer || 'ROOF'), ...circleData.map(e => e.layer || 'DRAIN'), ...faceData.map(e => e.layer || 'SURFACE'), ...textData.map(e => e.layer || 'ANNOTATION')])];
  const coords = (p, code = 10) => add(code, p.x, code + 10, p.y, code + 20, p.z);
  add(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1015', 9, '$INSUNITS', 70, 4, 9, '$MEASUREMENT', 70, 1);
  for (const [name, operation] of [['$EXTMIN', Math.min], ['$EXTMAX', Math.max]]) {
    add(9, name); coords({ x: operation(...bounds.map(p => p.x), 0), y: operation(...bounds.map(p => p.y), 0), z: operation(...bounds.map(p => p.z), 0) });
  }
  add(0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, layers.length);
  for (const layer of layers) add(0, 'LAYER', 100, 'AcDbSymbolTableRecord', 100, 'AcDbLayerTableRecord', 2, layer, 70, 0, 62, 7, 6, 'CONTINUOUS');
  add(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  for (const l of lineData) { add(0, 'LINE', 100, 'AcDbEntity', 8, l.layer || 'ROOF', 100, 'AcDbLine'); coords(l.from); coords(l.to, 11); }
  for (const c of circleData) { add(0, 'CIRCLE', 100, 'AcDbEntity', 8, c.layer || 'DRAIN', 100, 'AcDbCircle'); coords(c.center); add(40, c.radius); }
  for (const f of faceData) {
    if (f.points.length < 3 || f.points.length > 4) throw new RangeError('Ungültige CAD-Fläche.');
    add(0, '3DFACE', 100, 'AcDbEntity', 8, f.layer || 'SURFACE', 100, 'AcDbFace');
    for (let i = 0; i < 4; i++) coords(f.points[Math.min(i, f.points.length - 1)], 10 + i);
    add(70, 0); // All edges visible; also terminates the vertex list for older readers.
  }
  for (const t of textData) { add(0, 'TEXT', 100, 'AcDbEntity', 8, t.layer || 'ANNOTATION', 100, 'AcDbText'); coords(t.position); add(40, t.height, 1, t.value, 100, 'AcDbText'); }
  add(0, 'ENDSEC', 0, 'EOF');
  return `${pairs.join('\n')}\n`;
}

export function roofGeometryDxf(model) {
  if (!model?.valid || !ROOF_GEOMETRY_MODES.includes(model.mode)) throw new RangeError('Keine gültige Geometrie zum Exportieren.');
  const lines = [], circles = [], annotations = [];
  const hasFaces = Boolean(model.surfaceTriangles?.length);
  const mm = (p, elevated = false) => ({ x: p.x * 1000, y: p.y * 1000, z: elevated ? model.baseThicknessMm + roofHeightMmAt(model, p.x, p.y) : 0 });
  const line = (a, b, layer = 'ROOF') => lines.push({ from: mm(a, hasFaces && layer !== 'DIMENSIONS'), to: mm(b, hasFaces && layer !== 'DIMENSIONS'), layer });
  const text = (x, y, value) => annotations.push({ position: { x, y }, value });
  const L = model.length, B = model.width;
  if (hasFaces) for (const segment of model.boundarySegments) line(segment.from, segment.to);
  else {
    line({ x: 0, y: 0 }, { x: L, y: 0 }); line({ x: L, y: 0 }, { x: L, y: B });
    line({ x: L, y: B }, { x: 0, y: B }); line({ x: 0, y: B }, { x: 0, y: 0 });
  }
  for (const item of model.lines) line(item.from, item.to, item.kind === 'ridge' ? 'RIDGE' : item.kind === 'valley' ? 'VALLEY' : 'DRAIN');
  for (const d of model.drains) circles.push({ center: mm(d, hasFaces), radius: 100, layer: 'DRAIN' });
  line({ x: 0, y: -0.4 }, { x: L, y: -0.4 }, 'DIMENSIONS');
  line({ x: -0.4, y: 0 }, { x: -0.4, y: B }, 'DIMENSIONS');
  for (const x of [0, L]) line({ x, y: -0.5 }, { x, y: -0.3 }, 'DIMENSIONS');
  for (const y of [0, B]) line({ x: -0.5, y }, { x: -0.3, y }, 'DIMENSIONS');
  text(0, -700, `Laenge ${L * 1000} mm; Breite ${B * 1000} mm`);
  text(0, B * 1000 + 350, `Gefaelle ${model.slope}%; Hoehendifferenz ${Number(model.riseMm.toFixed(3))} mm; Grunddicke ${model.baseThicknessMm} mm`);
  text(0, B * 1000 + 650, 'Schematische Vorplanung - kein Verlege-/Entwaesserungsnachweis');
  text(0, B * 1000 + 950, 'x = Laenge; y = Breite; vorne y=0; alle CAD-Koordinaten in mm');
  const faces = hasFaces ? model.surfaceTriangles.map(triangle => ({ points: triangle.map(p => mm(p, true)), layer: 'FINISHED_SURFACE' })) : [];
  if (model.kind === 'planar') text(0, B * 1000 + 1250, 'Ebene Facetten; 45-Grad-Kehlen; 3D-Hoehen in mm; kein Hersteller-Plattenplan');
  if (model.kind === 'linear-valley') text(0, B * 1000 + 1250, 'Mittige Laengskehle ohne Laengsgefaelle; kein Ablaufnachweis');
  return roofDxfDocument({ lines, circles, faces, annotations });
}
