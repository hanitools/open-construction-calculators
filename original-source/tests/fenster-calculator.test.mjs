import assert from 'node:assert/strict';
import { calculateWindowNeeds, validateWindowRows, WINDOW_SUBSTRATES } from '../src/lib/calculators/fenster.mjs';
const base = { room: 'Wohnzimmer', width: 1200, height: 1400, quantity: 1, opening: 'dk', substrate: 'brick', material: 'pvc', glazing: 'double', quality: 'standard', manufacturer: '', model: '', rc2: false, remark: '', innerSill: true, outerSill: true };
const reference = calculateWindowNeeds([base, { ...base, width: 2200, height: 2200, opening: 'lift' }]);
assert.equal(reference.circumference, 14);
assert.equal(reference.supplies.find(item => item.name.startsWith('Anschlussband')).quantity, 16);
const rows = [
  { ...base, width: 3200, height: 2200, opening: 'lift', material: 'wood-aluminium', manufacturer: 'schueco', model: 'ASE 80', rc2: true, remark: 'anthrazit' },
  { ...base, room: 'Flur', width: 860, height: 1985, quantity: 2, opening: 'inside-door', material: 'wood', glazing: 'triple', innerSill: false, outerSill: false },
];
const result = calculateWindowNeeds(rows);
assert.equal(result.valid, true);
assert.equal(result.elements, 3);
assert.equal(result.elementPositions.length, 2);
assert.match(result.elementPositions[0].name, /Wohnzimmer.*Hebeschiebe/);
assert.match(result.elementPositions[0].basis, /3200 × 2200 mm.*Holz-Aluminium.*Schüco ASE 80.*RC2.*anthrazit/);
assert.equal(result.elementPositions[1].quantity, 2);
assert.ok(result.supplies.some(item => item.name.includes('Anschlussband')));
assert.ok(!result.supplies.some(item => /Zarge|Türbänder|Schloss|Fensterbank|Endkappe/.test(item.name)), 'No duplicate door kit and no window sills on sliding doors');
assert.ok(result.warnings.some(w => w.includes('über 3 m')));
assert.ok(result.warnings.some(w => w.includes('Hersteller und Modell')));
assert.ok(result.warnings.some(w => w.includes('Schwellenanschluss')));
assert.ok(!/3-fach/.test(result.elementPositions[1].basis), 'Do not turn an interior door into a triple-glazed element by inherited defaults');
for (const glazing of ['double', 'triple', 'sound', 'safety']) {
  const r = calculateWindowNeeds([{ ...base, glazing, rc2: true }]);
  assert.ok(r.warnings.some(w => w.includes('RC2') && w.includes('gesamten Elements') && w.includes('allein')));
}
assert.ok(WINDOW_SUBSTRATES.every(s => !/Fischer|Tox|\d×\d/.test(s[2])), 'No unverified named fixing recommendation');
const manySmall = calculateWindowNeeds([{ ...base, width: 300, height: 300, quantity: 10 }]);
assert.equal(manySmall.supplies.find(s => s.name.startsWith('Rahmenbefestigung')).quantity, 40, 'Round up per element before multiplying quantity');
const twoRows = calculateWindowNeeds([{ ...base, width: 300, height: 300, quantity: 4 }, { ...base, width: 300, height: 300, quantity: 6 }]);
assert.deepEqual(twoRows.supplies, manySmall.supplies, 'Splitting identical elements into rows must not change supplies');
const bank = calculateWindowNeeds([{ ...base, width: 1100 }]);
assert.equal(bank.supplies.find(s => s.name === 'Innen-Fensterbank').quantity, 1.17);
assert.ok(!bank.supplies.some(s => /Antidröhn/.test(s.name)), 'A bank surface fraction cannot determine linear metres without depth');
const garage = calculateWindowNeeds([{ ...base, opening: 'garage', width: 2500, height: 2200 }]);
assert.equal(garage.elements, 1); assert.equal(garage.circumference, 0); assert.deepEqual(garage.supplies, []);
assert.ok(garage.warnings.some(w => w.includes('Tor-/Herstellerplanung')));
const interior = calculateWindowNeeds([{ ...base, opening: 'inside-door' }]);
assert.deepEqual(interior.supplies, []); assert.match(interior.elementPositions[0].name, /mit Zarge/);
assert.deepEqual(calculateWindowNeeds([]).supplies, []);
for (const patch of [{ width: Infinity }, { width: '' }, { width: true }, { height: null }, { quantity: 1.2 }, { quantity: 0 }, { quantity: 1001 }, { opening: 'invented' }, { substrate: 'invented' }]) {
  const r = calculateWindowNeeds([{ ...base, ...patch }]); assert.equal(r.valid, false, JSON.stringify(patch)); assert.ok(r.errors.length); assert.deepEqual(r.supplies, []);
}
assert.equal(calculateWindowNeeds(null).valid, false);
assert.equal(calculateWindowNeeds(new Array(501).fill(base)).valid, false);
assert.deepEqual(validateWindowRows([{ ...base, width: '1200', height: '1400', quantity: '2' }]), []);
console.log('Window regression: validated quantities, per-element rounding, honest RC2/fastening assumptions, door kits, garage scope and precise sill lengths passed.');

const separatelySealed = calculateWindowNeeds([
  base, { ...base, width: 2200, height: 2200, opening: 'lift', separateSillSealing: true },
], { bandReservePercent: 20 });
assert.equal(separatelySealed.circumference, 14, 'frame perimeter for fixings does not change');
assert.ok(Math.abs(separatelySealed.sealingLengthM - 11.8) < 1e-9);
assert.equal(separatelySealed.bandReservePercent, 20);
assert.equal(separatelySealed.supplies.find(s => s.name.startsWith('Anschlussband')).quantity, 15);
assert.equal(separatelySealed.supplies.find(s => s.name.startsWith('Anschlussfolie')).quantity, 15);
assert.deepEqual(separatelySealed.supplies.filter(s => s.name.includes('Rahmenbefestigung')), reference.supplies.filter(s => s.name.includes('Rahmenbefestigung')));
assert.equal(calculateWindowNeeds([base], { bandReservePercent: 41 }).valid, false);
assert.equal(calculateWindowNeeds([{ ...base, separateSillSealing: 'true' }]).valid, false);
console.log('Window sealing: separate sill, independent fixing and custom reserve verified.');
