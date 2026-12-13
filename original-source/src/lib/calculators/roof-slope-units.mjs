export function roofSlopeInPercent(value, unit) {
  if (!Number.isFinite(value) || value < 0) return null;
  if (unit === 'percent') return value;
  if (unit === 'millimetres') return value / 10;
  if (unit === 'degrees' && value < 90) {
    const percent = Number((Math.tan(value * Math.PI / 180) * 100).toPrecision(14));
    // Accept the same model boundaries after copying the rounded angle from the input.
    if (Math.abs(percent - .5) < 2e-11) return .5;
    if (Math.abs(percent - 10) < 2e-11) return 10;
    return percent;
  }
  return null;
}

export function roofSlopeInUnit(percent, unit) {
  if (!Number.isFinite(percent) || percent < 0) return null;
  if (unit === 'percent') return percent;
  if (unit === 'millimetres') return percent * 10;
  if (unit === 'degrees') return Math.atan(percent / 100) * 180 / Math.PI;
  return null;
}
