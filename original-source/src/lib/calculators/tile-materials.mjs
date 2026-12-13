import { ceilQuantity } from './quantity-math.mjs';
import { within } from './tile-layout.mjs';

export const TILE_MATERIAL_BOX_LIMIT = 500;

export const TILE_GROUT_REFERENCE = Object.freeze({
  value: 'codex_x_tec',
  label: 'codex X-Tec Flex-Fugenmörtel schnell (12,5 kg)',
  gebinde: 12.5,
  minWidth: 2,
  maxWidth: 20,
  source: 'https://de.codex-x.com/detail/produkt/2959/x-tec',
});

export function sealantCartridges(lengthM, widthMm, depthMm) {
  if (!within(lengthM, 0, 10000) || !within(widthMm, 1, 50) || !within(depthMm, 1, 50)) return null;
  // One metre times one square millimetre equals one millilitre.
  const volumeMl = lengthM * widthMm * depthMm;
  return { volumeMl, cartridges: ceilQuantity(volumeMl / 310) };
}

export function tileOrderEstimate(areaM2, widthCm, lengthCm, wastePercent, tilesPerBox) {
  if (!within(areaM2, .1, 10000) || !within(widthCm, 5, 240) || !within(lengthCm, 5, 240)
    || !within(wastePercent, 0, 50) || !within(tilesPerBox, 0, TILE_MATERIAL_BOX_LIMIT) || !Number.isInteger(tilesPerBox)) return null;
  const tileAreaM2 = widthCm * lengthCm / 10000;
  const netPieces = areaM2 / tileAreaM2;
  const target = netPieces * (1 + wastePercent / 100);
  const packageSize = tilesPerBox || 1;
  const requiredPieces = ceilQuantity(target);
  const orderQuantity = ceilQuantity(target / packageSize);
  return { tileAreaM2, netPieces, requiredPieces, orderQuantity, suppliedPieces: orderQuantity * packageSize, packageSize };
}

export function waterproofingAreaEstimate(tileAreaM2, wetAreaM2) {
  if (!within(tileAreaM2, .1, 10000) || !within(wetAreaM2, 0, tileAreaM2)) return null;
  return wetAreaM2 || tileAreaM2;
}
