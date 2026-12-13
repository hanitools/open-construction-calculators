import assert from 'node:assert/strict';
import { calculatorDefaults, parseCalculatorProject, serializeCalculatorProject } from '../src/lib/calculators/calculator-project.mjs';
import { tileOrderEstimate, waterproofingAreaEstimate } from '../src/lib/calculators/tile-materials.mjs';

const custom = tileOrderEstimate(20, 20, 80, 10, 8);
assert.deepEqual(custom, { tileAreaM2: .16, netPieces: 125, requiredPieces: 138, orderQuantity: 18, suppliedPieces: 144, packageSize: 8 });
assert.equal(tileOrderEstimate(20, 30, 60, 8, 0).orderQuantity, 120);
assert.equal(tileOrderEstimate(20, 20, 80, 10, 0).orderQuantity, 138);
for (const [w, h, waste, box] of [[0, 80, 10, 8], [20, NaN, 10, 8], [20, 80, -1, 8], [20, 80, 10, 7.5]]) {
  assert.equal(tileOrderEstimate(20, w, h, waste, box), null);
}
assert.equal(waterproofingAreaEstimate(20, 8), 8);
assert.equal(waterproofingAreaEstimate(20, 0), 20);
assert.equal(waterproofingAreaEstimate(20, 21), null);

const slug = 'fliesen-rechner';
const old = calculatorDefaults(slug);
for (const key of ['tileWidthCm','tileLengthCm','useCustomWaste','customWastePercent','tilesPerBox','wetAreaM2','bandLengthM']) delete old[key];
const restored = parseCalculatorProject(serializeCalculatorProject(slug, old), slug);
assert.equal(restored.formatKey, '30x60');
assert.equal(restored.tilesPerBox, 0);
assert.equal(restored.wetAreaM2, 0);
const changed = { ...restored, formatKey: 'custom', tileWidthCm: 20, tileLengthCm: 80, useCustomWaste: true, customWastePercent: 10, tilesPerBox: 8 };
assert.deepEqual(parseCalculatorProject(serializeCalculatorProject(slug, changed), slug), changed);
console.log('PASS: free tile formats, project waste, box rounding, measured sealing areas and old project files');
