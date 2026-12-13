// Exact plan-area distributions for the conceptual continuous geometry, not a factory plate schedule.
const RADIAL_MODES = new Set(['punkt', 'doppelablauf_laengs']);
const PLANAR_MODES = new Set(['punkt_planar', 'doppelablauf_planar']);
const LINEAR_MODES = new Set(['linie_vorne', 'linie_hinten', 'linie_mittig', 'schweineruecken_quer', 'schweineruecken_laengs']);

/** Area of a radius-r quarter disk intersected with [0,a] x [0,b]. */
function diskRectangleArea(r, a, b) {
  if (r <= 0) return 0;
  if (r >= Math.hypot(a, b)) return a * b;
  const right = Math.min(a, r);
  const flatEnd = Math.min(right, Math.sqrt(Math.max(0, r * r - b * b)));
  const primitive = x => .5 * (x * Math.sqrt(Math.max(0, r * r - x * x)) + r * r * Math.asin(Math.min(1, x / r)));
  return Math.max(0, Math.min(a * b, b * flatEnd + primitive(right) - primitive(flatEnd)));
}

export function estimateRoofBands(geometry, { nominalStepMm = 25, startMm = 30, plateAreaM2 = 1.44 } = {}) {
  const invalid = { bands: [], meanRiseMm: 0 };
  if (!geometry?.valid || ![nominalStepMm, plateAreaM2].every(n => Number.isFinite(n) && n > 0) || !Number.isFinite(startMm) || startMm < 0 || !Number.isFinite(geometry.riseMm) || geometry.riseMm <= 0) return invalid;
  if (!Number.isSafeInteger(Math.ceil(geometry.areaM2 / plateAreaM2))) return invalid;
  if (!RADIAL_MODES.has(geometry.mode) && !PLANAR_MODES.has(geometry.mode) && !LINEAR_MODES.has(geometry.mode)) return invalid;
  // At most 180 positions, including very small requested steps. Avoid overflow for subnormal steps.
  const stepMm = nominalStepMm >= geometry.riseMm / 180
    ? nominalStepMm
    : nominalStepMm * Math.ceil(geometry.riseMm / 180 / nominalStepMm);
  const safeStepMm = Number.isFinite(stepMm) ? stepMm : geometry.riseMm / 180;
  let fractionAt, meanRiseMm;
  if (PLANAR_MODES.has(geometry.mode)) {
    const a = geometry.length / (geometry.mode === 'punkt_planar' ? 1 : 4);
    const b = geometry.width / (geometry.mode === 'punkt_planar' ? 1 : 2);
    const m = Math.min(a, b), M = Math.max(a, b);
    fractionAt = rise => { const r = Math.max(0, rise / (geometry.slope * 10)); return Math.min(r, a) * Math.min(r, b) / (a * b); };
    meanRiseMm = (M / 2 + m * m / (6 * M)) * geometry.slope * 10;
  } else if (RADIAL_MODES.has(geometry.mode)) {
    // Two-drain cells consist of eight congruent quarter rectangles.
    const a = geometry.length / (geometry.mode === 'punkt' ? 1 : 4);
    const b = geometry.width / (geometry.mode === 'punkt' ? 1 : 2);
    const diagonal = Math.hypot(a, b);
    fractionAt = rise => diskRectangleArea(rise / (geometry.slope * 10), a, b) / (a * b);
    meanRiseMm = (2 * a * b * diagonal + a ** 3 * Math.asinh(b / a) + b ** 3 * Math.asinh(a / b)) / (6 * a * b) * geometry.slope * 10;
  } else {
    fractionAt = rise => Math.max(0, Math.min(1, rise / geometry.riseMm));
    meanRiseMm = geometry.riseMm / 2;
  }
  const bands = [];
  const bandCount = Math.min(180, Math.ceil(geometry.riseMm / safeStepMm));
  let previousFraction = 0;
  for (let index = 0; index < bandCount; index++) {
    const lowerRise = index * safeStepMm;
    const upperRise = index === bandCount - 1 ? geometry.riseMm : Math.min((index + 1) * safeStepMm, geometry.riseMm);
    const fraction = index === bandCount - 1 ? 1 : fractionAt(upperRise);
    const share = Math.max(0, fraction - previousFraction);
    previousFraction = fraction;
    if (share <= 0) continue;
    const areaM2 = geometry.areaM2 * share;
    // Suppress only roundoff at integer quotients; a genuinely partial plate still rounds up.
    const pieces = areaM2 / plateAreaM2;
    bands.push({ lowerMm: startMm + lowerRise, upperMm: startMm + upperRise, areaM2, sharePercent: 100 * share, estimatedPieces: Math.max(1, Math.ceil(pieces - 8 * Number.EPSILON * Math.max(1, pieces))) });
  }
  return { bands, meanRiseMm, stepMm: safeStepMm, method: 'Analytische Flächenverteilung; gerundete Materialorientierung ohne Zuschnittoptimierung' };
}
