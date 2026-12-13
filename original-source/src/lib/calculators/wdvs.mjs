import { ceilQuantity } from './quantity-math.mjs';
import { within } from './tile-layout.mjs';
import { subtractMeasurement } from './area-measurement.mjs';

const weber300 = Object.freeze({
  product: 'weber.therm 300',
  adhesiveRate: 5,
  reinforcementRate: 7,
  source: 'https://www.de.weber/files/de/2023-04/Ansicht_Fassadenguide_2021.pdf',
});

export const WDVS_MORTAR_REFERENCES = Object.freeze({
  weber_a100: weber300,
  weber_a200: weber300,
  weber_plus_ultra: Object.freeze({
    product: 'weber.therm plus ultra',
    adhesiveRate: 5,
    reinforcementRate: 7,
    source: 'https://www.de.weber/files/de/2025-12/TM_weber_therm_plus_ultra_1628_de.pdf',
  }),
});

export function insulationLayerEstimate(thicknessMm, lambda) {
  if (!within(thicknessMm, 20, 400) || !within(lambda, 0.015, 0.12)) return null;
  const resistance = thicknessMm / 1000 / lambda;
  return { resistance, layerU: 1 / (0.13 + resistance + 0.04) };
}

export function resolveFacadeArea(grossAreaM2, openingsAreaM2) {
  if (!within(grossAreaM2, 1, 10000) || !within(openingsAreaM2, 0, 10000)) {
    return { valid: false, error: 'Bitte Fassadenfläche und Öffnungsabzug in m² vollständig eingeben.' };
  }
  const netAreaM2 = subtractMeasurement(grossAreaM2, openingsAreaM2);
  if (netAreaM2 < 1) {
    return { valid: false, error: 'Nach Abzug der Öffnungen muss mindestens 1 m² Fassadenfläche verbleiben.' };
  }
  return { valid: true, grossAreaM2, openingsAreaM2, netAreaM2 };
}

export function insulationComparison(base, thicknessMm, lambda) {
  const variant = insulationLayerEstimate(thicknessMm, lambda);
  if (!variant || !Number.isFinite(base?.layerU) || base.layerU <= 0) return null;
  return { variant, changePercent: (variant.layerU / base.layerU - 1) * 100 };
}


// Area-based purchasing estimate, independent of the selected WDVS system.
// Board formatting and packaging are caller-supplied; opening details and actual cuts are excluded.
export function wdvsBoardOrder({netAreaM2, reservePercent=5, boardLengthMm, boardWidthMm, boardsPerPack=0}={}){
  if(!within(netAreaM2,1,10000)||!within(reservePercent,0,30)
    ||!within(boardLengthMm,100,4000)||!within(boardWidthMm,100,4000)
    ||!within(boardsPerPack,0,500)||!Number.isInteger(boardsPerPack))return null;
  const boardAreaM2=boardLengthMm*boardWidthMm/1000000;
  const targetAreaM2=netAreaM2*(1+reservePercent/100);
  const boardCount=ceilQuantity(targetAreaM2/boardAreaM2);
  const packCount=boardsPerPack?ceilQuantity(boardCount/boardsPerPack):null;
  const purchasedBoards=packCount===null?boardCount:packCount*boardsPerPack;
  return {boardAreaM2,targetAreaM2,boardCount,packCount,purchasedBoards,purchasedAreaM2:purchasedBoards*boardAreaM2};
}
