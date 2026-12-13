import {ceilQuantity} from './quantity-math.mjs';
// Rectangular schematic only: no cutting kerf, perimeter joint or offcut reuse.
export function within(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}
export function groutConsumption(aCm, bCm, widthMm, depthMm, density = 1.6) {
  if (![aCm, bCm, widthMm, depthMm, density].every(v => typeof v === 'number' && Number.isFinite(v) && v > 0)) return null;
  return ((aCm * 10 + bCm * 10) / (aCm * 10 * bCm * 10)) * widthMm * depthMm * density;
}
export function drywallPlateCount(area, layers, reserve = 0.05, plateLengthM = 2.5, sides = 2) {
  if (![area, layers].every(v => typeof v === 'number' && Number.isFinite(v) && v > 0) || ![1,2].includes(sides) || !within(reserve, 0, 1) || !within(plateLengthM, 1, 4)) return null;
  return ceilQuantity(area * sides * layers * (1 + reserve) / (1.25 * plateLengthM));
}
export function calcLayout({ roomW_cm: width, roomH_cm: height, tileW, tileH, fuge_mm, musterValue, anlauf }) {
  if (![width, height, tileW, tileH].every(v => within(v, 0.01, 2000)) || !within(fuge_mm, 0, 20)
    || !['raster', 'halb', 'drittel'].includes(musterValue) || !['linksunten', 'mitte'].includes(anlauf)) return null;
  const stepX = tileW + fuge_mm / 10, stepY = tileH + fuge_mm / 10;
  // Keep a tile centred on the room centre; shift grid back to its first intersecting tile.
  const originX = anlauf === 'mitte' ? (width - tileW) / 2 : 0;
  const originY = anlauf === 'mitte' ? (height - tileH) / 2 : 0;
  const firstY = Math.floor(-originY / stepY);
  const lastY = Math.ceil((height - originY) / stepY);
  const estimated = (Math.ceil(width / stepX) + 3) * (Math.ceil(height / stepY) + 3);
  if (estimated > 20000) return null; // Keep rendering bounded for callers outside the UI.
  const tiles = [], cuts = [];
  for (let row = firstY; row <= lastY; row++) {
    const y = originY + row * stepY;
    const cycle = musterValue === 'drittel' ? 3 : musterValue === 'halb' ? 2 : 1;
    const phase = ((row % cycle) + cycle) % cycle;
    // Offset the tile-and-joint grid so vertical joints are evenly staggered.
    const offset = phase * stepX / cycle;
    const baseX = originX - offset;
    const firstX = Math.floor(-baseX / stepX);
    const lastX = Math.ceil((width - baseX) / stepX);
    for (let col = firstX; col <= lastX; col++) {
      const x = baseX + col * stepX;
      const visX = Math.max(0, x), visY = Math.max(0, y);
      const w = Math.min(width, x + tileW) - visX, h = Math.min(height, y + tileH) - visY;
      if (w <= 1e-8 || h <= 1e-8) continue; // Preserve even tiny positive edge slivers.
      const cell = { x: visX, y: visY, w, h, origX: x, origY: y };
      (Math.abs(w - tileW) < 1e-8 && Math.abs(h - tileH) < 1e-8 ? tiles : cuts).push(cell);
    }
  }
  const coveredCm2 = [...tiles, ...cuts].reduce((sum, t) => sum + t.w * t.h, 0);
  const grossCm2 = (tiles.length + cuts.length) * tileW * tileH;
  return { tiles, cuts, coveredM2: coveredCm2 / 10000, jointM2: Math.max(0, width * height - coveredCm2) / 10000,
    wasteM2: Math.max(0, grossCm2 - coveredCm2) / 10000 };
}
