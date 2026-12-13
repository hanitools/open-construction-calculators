/** Round up a quantity to a supply increment, ignoring only IEEE-754 construction noise. */
export function ceilQuantity(value, increment = 1) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || typeof increment !== 'number' || !Number.isFinite(increment) || increment <= 0) return null;
  const scaled = value / increment;
  if (!Number.isFinite(scaled) || scaled > Number.MAX_SAFE_INTEGER) return null;
  const nearest = Math.round(scaled);
  const corrected = (nearest > 0 || scaled === 0) && Math.abs(scaled - nearest) <= 8 * Number.EPSILON * Math.max(1, Math.abs(scaled)) ? nearest : scaled;
  return Math.ceil(corrected) * increment;
}
