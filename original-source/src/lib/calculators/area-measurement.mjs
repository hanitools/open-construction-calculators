const finite = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
export function subtractMeasurement(grossAreaM2, deductionAreaM2) {
  const raw = grossAreaM2 - deductionAreaM2;
  const rounded = Math.round(raw * 1e12) / 1e12;
  const tolerance = 32 * Number.EPSILON * Math.max(1, Math.abs(grossAreaM2), Math.abs(deductionAreaM2), Math.abs(raw));
  return Math.abs(raw - rounded) <= tolerance ? rounded : raw;
}

export const TILE_AREA_MODES = Object.freeze({
  NET: 'net',
  GROSS_MINUS_DEDUCTION: 'gross-minus-deduction',
});

/**
 * Resolves the one numeric area consumed by the tile quantity formulas.
 * A deduction is a user-entered area only; it does not describe or draw an opening.
 */
export function resolveTileArea({ areaMode = TILE_AREA_MODES.NET, flaeche, grossAreaM2, deductionAreaM2 }) {
  if (areaMode === TILE_AREA_MODES.NET) {
    if (!finite(flaeche, 0.1, 10000)) return { valid: false, error: 'Bitte eine Nettofläche von 0,1 bis 10.000 m² eingeben.' };
    return { valid: true, areaMode, effectiveAreaM2: flaeche, grossAreaM2: null, deductionAreaM2: null };
  }
  if (areaMode !== TILE_AREA_MODES.GROSS_MINUS_DEDUCTION) return { valid: false, error: 'Unbekannte Flächenart.' };
  if (!finite(grossAreaM2, 0.1, 10000) || !finite(deductionAreaM2, 0, 10000)) return { valid: false, error: 'Bitte Bruttofläche und manuellen Abzug vollständig eingeben.' };
  const effectiveAreaM2 = subtractMeasurement(grossAreaM2, deductionAreaM2);
  if (!finite(effectiveAreaM2, 0.1, 10000)) return { valid: false, error: 'Der manuelle Abzug muss kleiner als die Bruttofläche sein; mindestens 0,1 m² Nettofläche bleiben erforderlich.' };
  return { valid: true, areaMode, effectiveAreaM2, grossAreaM2, deductionAreaM2 };
}
