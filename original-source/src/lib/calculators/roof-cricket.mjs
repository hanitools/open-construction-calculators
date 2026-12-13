import { roofDxfDocument } from './roof-geometry.mjs';

/**
 * Generic diamond cricket between equal-height drains in a symmetric roof valley.
 * x,y metres, heights millimetres. pL and pQ describe the ADDED wedge, not
 * manufacturer plate names or the final surface slope. The roof valley below
 * rises at pBase away from y=width/2. No longitudinal fall of the substrate.
 */
export function computeRoofCricket({ drainDistanceM = 6, baseSlopePercent = 2, longitudinalSlopePercent = 2, transverseSlopePercent = 8, baseThicknessMm = 0 } = {}) {
  const raw = { drainDistanceM, baseSlopePercent, longitudinalSlopePercent, transverseSlopePercent, baseThicknessMm };
  const values = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN]));
  const errors = [];
  for (const [key, min, max, name, unit] of [
    ['drainDistanceM', .5, 100, 'Ablaufabstand', 'm'],
    ['baseSlopePercent', 0, 10, 'Grundgefälle', '%'],
    ['longitudinalSlopePercent', .1, 10, 'Längsgefälle des Zusatzkörpers', '%'],
    ['transverseSlopePercent', .1, 30, 'Quergefälle des Zusatzkörpers', '%'],
    ['baseThicknessMm', 0, 1000, 'Grunddicke', 'mm'],
  ]) if (!Number.isFinite(values[key]) || values[key] < min || values[key] > max) errors.push(`${name} muss zwischen ${min} und ${max} ${unit} liegen.`);
  if (errors.length) return { valid: false, kind: 'cricket', mode: 'dachreiter', errors, warnings: [] };
  const { drainDistanceM: D, baseSlopePercent: pB, longitudinalSlopePercent: pL, transverseSlopePercent: pQ } = values;
  const B = D * pL / pQ;
  if (B > 100) return { valid: false, kind: 'cricket', mode: 'dachreiter', errors: ['Die berechnete Dachreiterbreite überschreitet 100 m. Gefälle und Abstand prüfen.'], warnings: [] };
  const H = D * pL * 5;
  const warnings = [];
  if (pB === 0) warnings.push('Ohne Grundgefälle bleiben die vier Randkehlen und die umgebende Dachfläche waagerecht; die Abläufe sind nicht über durchgehend fallende Randkehlen angebunden.');
  if (pQ <= pB) warnings.push('Das Zusatz-Quergefälle ist nicht größer als das Grundgefälle: Die fertige Oberfläche bildet quer keinen nach außen fallenden Dachreiterrücken.');
  const edgeSlopePercent = pB * pL / Math.hypot(pQ, pL);
  if (pB > 0 && edgeSlopePercent < .5) warnings.push('Das geometrische Gefälle der schrägen Randkehlen liegt unter 0,5 %. Bautoleranzen, Durchbiegung und Ablaufanschlüsse müssen gesondert geprüft werden.');
  const model = {
    valid: true, errors: [], warnings, kind: 'cricket', mode: 'dachreiter', ...values,
    label: 'Dachreiter zwischen zwei Abläufen – Zusatzkörper auf symmetrischem Kehlgrundgefälle',
    length: D, width: B, areaM2: D * B, footprintAreaM2: D * B / 2,
    addedPeakMm: H, riseMm: Math.max(H, 5 * B * pB), maxRunM: D / 2,
    // Generic previews can use slope only as the longitudinal ridge slope.
    slope: pL,
    addedVolumeM3: D * B / 2 * H / 3000,
    meanAddedThicknessMm: H / 3,
    slopes: {
      basePercent: pB,
      longitudinalAddedPercent: pL,
      transverseAddedPercent: pQ,
      resultantTransversePercent: pQ - pB,
      resultantFacePercent: Math.hypot(pL, pQ - pB),
      edgeSlopePercent,
    },
    drainage: {
      hasCrossRidge: pQ > pB,
      hasFallingEdgeValleys: pB > 0 && pQ > pB,
      hydraulicProof: false,
    },
  };
  const vertex = (id, x, y) => ({ id, x, y, addedHeightMm: cricketAddedHeightMmAt(model, x, y), baseHeightMm: cricketBaseHeightMmAt(model, x, y), heightMm: cricketHeightMmAt(model, x, y) });
  const left = vertex('drain-left', 0, B / 2), right = vertex('drain-right', D, B / 2);
  const front = vertex('edge-front', D / 2, 0), back = vertex('edge-back', D / 2, B);
  const center = vertex('ridge-center', D / 2, B / 2);
  const footprint = [left, front, right, back];
  model.drains = [left, right];
  model.footprint = footprint;
  model.vertices = [left, front, right, back, center];
  model.ridge = [left, center, right];
  model.triangles = footprint.map((p, i) => [center, p, footprint[(i + 1) % 4]]);
  const corners = [vertex('corner-left-front', 0, 0), vertex('corner-right-front', D, 0), vertex('corner-right-back', D, B), vertex('corner-left-back', 0, B)];
  model.surfaceTriangles = [...model.triangles, ...footprint.map((p, i) => [p, corners[i], footprint[(i + 1) % 4]])];
  model.lines = [
    { kind: 'ridge', from: left, to: center }, { kind: 'ridge', from: center, to: right },
    { kind: 'hip', from: center, to: front }, { kind: 'hip', from: center, to: back },
    ...footprint.map((p, i) => ({ kind: 'valley', from: p, to: footprint[(i + 1) % 4] })),
  ];
  model.section = { from: left, to: right };
  model.crossSection = { from: front, to: back };
  return model;
}

function checkPoint(model, xM, yM) {
  const tolerance = 16 * Number.EPSILON * Math.max(1, model?.length || 0, model?.width || 0);
  if (!model?.valid || model.kind !== 'cricket' || !Number.isFinite(xM) || !Number.isFinite(yM) || xM < -tolerance || yM < -tolerance || xM > model.length + tolerance || yM > model.width + tolerance) throw new RangeError('Ungültiger Dachreiterpunkt.');
  return [Math.max(0, Math.min(model.length, xM)), Math.max(0, Math.min(model.width, yM))];
}
/** Added wedge thickness, zero outside/on the diamond footprint and at both drains. */
export function cricketAddedHeightMmAt(model, xM, yM) {
  [xM, yM] = checkPoint(model, xM, yM);
  return Math.max(0, 10 * (model.longitudinalSlopePercent * Math.min(xM, model.length - xM) - model.transverseSlopePercent * Math.abs(yM - model.width / 2)));
}
/** Symmetric base-valley rise, excludes the constant base insulation thickness. */
export function cricketBaseHeightMmAt(model, xM, yM) {
  [xM, yM] = checkPoint(model, xM, yM);
  return 10 * model.baseSlopePercent * Math.abs(yM - model.width / 2);
}
/** Finished-surface rise relative to drain level, excludes baseThicknessMm. */
export function cricketHeightMmAt(model, xM, yM) {
  return cricketBaseHeightMmAt(model, xM, yM) + cricketAddedHeightMmAt(model, xM, yM);
}

export function roofCricketDxf(model) {
  if (!model?.valid || model.kind !== 'cricket') throw new RangeError('Kein gültiger Dachreiter zum Exportieren.');
  const mm = p => ({ x: p.x * 1000, y: p.y * 1000, z: p.heightMm + model.baseThicknessMm });
  const lines = model.lines.map(l => ({ layer: l.kind.toUpperCase(), from: mm(l.from), to: mm(l.to) }));
  const faces = model.surfaceTriangles.map(points => ({ points: points.map(mm), layer: 'FINISHED_SURFACE' }));
  const circles = model.drains.map(d => ({ center: mm(d), radius: Math.min(100, model.width * 100), layer: 'DRAIN' }));
  const annotations = [];
  const label = (y, value) => annotations.push({ position: { x: 0, y }, value, height: 100 });
  const n = v => Number(v.toFixed(4));
  label(-400, `Dachreiter: Ablaufabstand ${n(model.length * 1000)} mm; Rautenbreite ${n(model.width * 1000)} mm`);
  label(-600, `Zusatz: Laengs ${model.longitudinalSlopePercent}%; Quer ${model.transverseSlopePercent}%; Hochpunkt ${n(model.addedPeakMm)} mm`);
  label(-800, `Grundgefaelle ${model.baseSlopePercent}%; Quer resultierend ${n(model.slopes.resultantTransversePercent)}%; Randkehle ${n(model.slopes.edgeSlopePercent)}%`);
  label(-1000, `Grunddicke ${model.baseThicknessMm} mm; Zusatzvolumen ${n(model.addedVolumeM3)} m3; CAD x,y,z in mm`);
  label(-1200, 'Generische Vorplanung; gleich hohe Ablaeufe; symmetrische Grundkehle; kein Hersteller-/Entwaesserungsnachweis');
  for (let i = 0; i < model.warnings.length; i++) label(-1400 - i * 200, `WARNUNG: ${model.warnings[i]}`);
  return roofDxfDocument({ lines, faces, circles, annotations });
}
