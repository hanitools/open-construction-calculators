import assert from 'node:assert/strict';
import { computeRoofGeometry } from '../src/lib/calculators/roof-geometry.mjs';
import { roofSlopeInPercent, roofSlopeInUnit } from '../src/lib/calculators/roof-slope-units.mjs';

assert.equal(roofSlopeInPercent(20, 'millimetres'), 2);
assert.equal(roofSlopeInUnit(2, 'millimetres'), 20);
assert.equal(roofSlopeInUnit(2, 'degrees').toFixed(3), '1.146');
for (const percent of [0, .5, 2, 5, 10]) {
  assert.equal(roofSlopeInPercent(roofSlopeInUnit(percent, 'degrees'), 'degrees'), percent);
}
for (const invalid of [NaN, Infinity, -1, '']) assert.equal(roofSlopeInPercent(invalid, 'degrees'), null);
assert.equal(roofSlopeInPercent(90, 'degrees'), null);
assert.equal(roofSlopeInPercent(2, 'undefined'), null);
for (const unit of ['percent', 'millimetres', 'degrees']) {
  const slope = roofSlopeInPercent(roofSlopeInUnit(2, unit), unit);
  const geometry = computeRoofGeometry({ length: 5, width: 6, slope, mode: 'linie_vorne' });
  assert.equal(geometry.riseMm, 120);
  assert.equal(geometry.maxRunM, 6);
}
console.log('PASS: %, Grad, mm/m und unveränderte 120-mm-Referenz für 6 m Gefälleweg.');
for (const boundary of [.5, 10]) {
  const displayed = Number(roofSlopeInUnit(boundary, 'degrees').toPrecision(12));
  const slope = roofSlopeInPercent(displayed, 'degrees');
  assert.equal(slope, boundary);
  assert.equal(computeRoofGeometry({ length: 5, width: 6, slope, mode: 'linie_vorne' }).valid, true);
}
assert.ok(roofSlopeInPercent(5.711, 'degrees') > 10, 'a materially different input remains outside the range');
