import assert from 'node:assert/strict';
import { calculatorDefaults, parseCalculatorProject, serializeCalculatorProject } from '../src/lib/calculators/calculator-project.mjs';
import { resolveFacadeArea, insulationLayerEstimate, insulationComparison } from '../src/lib/calculators/wdvs.mjs';

assert.deepEqual(resolveFacadeArea(64, 12.4), { valid: true, grossAreaM2: 64, openingsAreaM2: 12.4, netAreaM2: 51.6 });
assert.equal(resolveFacadeArea(4.1, 3.1).netAreaM2, 1);
for (const [gross, openings] of [[100, 100], [10, 9.01], [10, 11], [10, -1], [10, ''], [Infinity, 0]]) {
  assert.equal(resolveFacadeArea(gross, openings).valid, false);
}

const base = insulationLayerEstimate(140, .035);
const comparison = insulationComparison(base, 180, .035);
assert.equal(comparison.variant.layerU.toFixed(3), '0.188');
assert.equal(comparison.changePercent.toFixed(1), '-21.5');
assert.equal(insulationComparison(base, 180, 0), null);

const slug = 'wdvs-rechner';
const defaults = calculatorDefaults(slug);
const old = { ...defaults };
for (const key of ['openingsAreaM2', 'boardWastePercent', 'meshAllowancePercent', 'compareInsulation', 'comparisonThicknessMm', 'comparisonLambda']) delete old[key];
const restored = parseCalculatorProject(serializeCalculatorProject(slug, old), slug);
assert.equal(restored.flaeche, old.flaeche);
assert.equal(restored.openingsAreaM2, 0);
assert.equal(restored.boardWastePercent, 5);
assert.equal(restored.meshAllowancePercent, 15);
assert.equal(restored.compareInsulation, false);
assert.equal(restored.comparisonThicknessMm, 180);
assert.equal(restored.comparisonLambda, .035);
console.log('PASS: WDVS measured openings, decimal threshold, variant comparison and old-project defaults');

import test from 'node:test';
import {wdvsBoardOrder} from '../src/lib/calculators/wdvs.mjs';
test('WDVS 100 m² + 5%, 1000 × 500 mm, 4 Platten pro Paket',()=>{
 const r=wdvsBoardOrder({netAreaM2:100,reservePercent:5,boardLengthMm:1000,boardWidthMm:500,boardsPerPack:4});
 assert.equal(r.boardCount,210);assert.equal(r.packCount,53);assert.equal(r.purchasedBoards,212);assert.equal(r.purchasedAreaM2,106);
});
test('WDVS ohne bekannte Verpackung: Stückzahl ohne fiktive Pakete',()=>{
 const r=wdvsBoardOrder({netAreaM2:48,boardLengthMm:1000,boardWidthMm:500});
 assert.equal(r.boardCount,101);assert.equal(r.packCount,null);assert.equal(r.purchasedBoards,101);
});
test('WDVS unzulässiges Format, Paketbruchteil und fehlende Nettofläche',()=>{
 const b={netAreaM2:100,boardLengthMm:1000,boardWidthMm:500};
 assert.equal(wdvsBoardOrder({...b,boardWidthMm:0}),null);
 assert.equal(wdvsBoardOrder({...b,boardsPerPack:2.3}),null);
 assert.equal(wdvsBoardOrder({...b,netAreaM2:null}),null);
});
test('WDVS alte Projektdateien erhalten neue optionale Standardmaße',()=>{
 const old=calculatorDefaults('wdvs-rechner');
 delete old.boardLengthMm;delete old.boardWidthMm;delete old.boardsPerPack;
 const data=parseCalculatorProject(serializeCalculatorProject('wdvs-rechner',old),'wdvs-rechner');
 assert.equal(data.boardLengthMm,1000);assert.equal(data.boardWidthMm,500);assert.equal(data.boardsPerPack,0);
});
