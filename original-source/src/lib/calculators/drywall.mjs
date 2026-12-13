import { ceilQuantity } from './quantity-math.mjs';
import { within, drywallPlateCount } from './tile-layout.mjs';

export const UNIFLOTT_DATASHEET = 'https://knauf.com/api/download-center/v1/assets/d91e13c1-e7f9-4047-8f29-e3bad40d19b4?country=de&download=true';

// K4604_DSP.de (12/2025), p. 3, Q2 for 12.5 mm HRAK board.
// Wall rates already cover both sides and the complete layer build-up.
const fillerRates = Object.freeze({ w111: 0.5, w112: 0.8, w113: 1, w118: null, lining1: null, lining2: null });

export function drywallFillerEstimate(wallAreaM2, system, overrideRate = 0) {
  if (!within(wallAreaM2, 0.1, 10000) || !Object.hasOwn(fillerRates, system)) return null;
  const rate = overrideRate === 0 ? fillerRates[system] : overrideRate;
  if (!within(rate, 0.05, 10)) return null;
  const netKg = wallAreaM2 * rate;
  return { rate, netKg, quantityKg: ceilQuantity(netKg), fromReference: overrideRate === 0 };
}

// Geometric planning only. Openings do not determine their own framing or edge details.
export function drywallAreaEstimate({ grossAreaM2, heightM, layers, sides = 2, plateLengthM = 2.5, openingsAreaM2 = 0, reservePercent = 5 } = {}) {
  if (!within(grossAreaM2, 0.1, 10000) || !within(heightM, 0.5, 10)
    || ![1,2].includes(sides) || !Number.isInteger(layers) || !within(layers, 1, 3) || !within(plateLengthM, 1, 4)
    || !within(openingsAreaM2, 0, 10000) || openingsAreaM2 >= grossAreaM2
    || !within(reservePercent, 0, 30)) return null;
  const netAreaM2 = grossAreaM2 - openingsAreaM2;
  const wallLengthM = grossAreaM2 / heightM;
  const boardAreaM2 = netAreaM2 * sides * layers;
  return {
    grossAreaM2, openingsAreaM2, netAreaM2, wallLengthM, boardAreaM2, reservePercent, sides,
    boardAreaWithReserveM2: boardAreaM2 * (1 + reservePercent / 100),
    boardCount: drywallPlateCount(netAreaM2, layers, reservePercent / 100, plateLengthM, sides),
    closedBoardCount: drywallPlateCount(grossAreaM2, layers, reservePercent / 100, plateLengthM, sides),
    insulationAreaM2: ceilQuantity(netAreaM2 * (1 + reservePercent / 100)),
    cwLengthM: (ceilQuantity(wallLengthM / 0.625) + 1) * heightM,
    uwLengthM: wallLengthM * 2,
  };
}
