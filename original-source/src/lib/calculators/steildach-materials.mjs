import {within} from './tile-layout.mjs';
import {ceilQuantity} from './quantity-math.mjs';

// Only the roof covering is deducted. A summed opening area cannot describe
// framing, insulation reveals, membrane upstands or other connection details.
export function roofCoveringEstimate({grossAreaM2, openingsAreaM2 = 0, reservePercent = 8, tileRateOverride = 0, model} = {}) {
  if (!within(grossAreaM2,1,10000) || !within(openingsAreaM2,0,10000) || openingsAreaM2 >= grossAreaM2
    || !within(reservePercent,0,30) || !(tileRateOverride === 0 || within(tileRateOverride,.1,100))
    || !model || !within(model.stk_qm_max,.1,100) || !within(model.stk_qm_min,.1,100)
    || model.stk_qm_min > model.stk_qm_max || !['range','minimum','approx'].includes(model.demandKind)) return null;
  const manual = tileRateOverride > 0;
  const rate = manual ? tileRateOverride : model.stk_qm_max;
  const outsideReference = manual && ((model.demandKind === 'range' && (rate < model.stk_qm_min || rate > model.stk_qm_max)) || (model.demandKind === 'minimum' && rate < model.stk_qm_min));
  const warning = outsideReference
    ? 'Eigener Verbrauch außerhalb des hinterlegten Herstellerbereichs bzw. unter dem Mindestwert. Modell und Deckmaß prüfen; gerechnet wird unverändert mit deiner Vorgabe.'
    : manual && model.demandKind === 'approx'
      ? 'Der hinterlegte Näherungswert ist kein zulässiger Bereich. Eigenen Verbrauch mit Deckmaß und Produktunterlagen prüfen.'
      : null;
  const netAreaM2 = grossAreaM2 - openingsAreaM2;
  return {grossAreaM2,openingsAreaM2,netAreaM2,rate,manual,outsideReference,warning,
    tileNet:netAreaM2*rate,
    tileCount:ceilQuantity(netAreaM2*rate*(1+reservePercent/100)),
    closedTileCount:ceilQuantity(grossAreaM2*rate*(1+reservePercent/100))};
}
