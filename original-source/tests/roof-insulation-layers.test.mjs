import assert from 'node:assert/strict';
import {
  ROOF_BASE_MATERIALS,
  ROOF_MATERIAL_REFERENCES,
  SHARED_ROOF_MATERIAL,
  bauderRoofDetails,
  roofInsulationEstimate,
} from '../src/lib/calculators/roof-material-references.mjs';
import {
  QUICK_ROOF_DEFAULTS,
  workspaceProject,
} from '../src/lib/calculators/workspace-project.mjs';

import { computeRoofGeometry } from '../src/lib/calculators/roof-geometry.mjs';
import { computeRoofCricket } from '../src/lib/calculators/roof-cricket.mjs';

const base = ROOF_BASE_MATERIALS.find(material => material.value === 'bauder_pir_fa');
const taper = ROOF_MATERIAL_REFERENCES.find(material => material.value === 'bauder_pir_t');
const estimate = roofInsulationEstimate({ base, taper, baseMm: 80, taperMm: 60, shared: false });
assert.equal(estimate.baseLambda, .023);
assert.equal(estimate.taperLambda, .028);
assert.equal(estimate.uValue.toFixed(3), '0.174');
assert.equal(Math.ceil(18 / (base.plateLDefault * base.plateBDefault / 1e6)), 7);
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 0, taperMm: 0 }).uValue, null);
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 0, taperMm: 80 }).baseLambda, null);
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 0, taperMm: 80 }).taperLambda, .027);
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 0, taperMm: 120 }).taperLambda, .026);
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 79, taperMm: 0 }).baseLambda, .024);
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 79, taperMm: 0 }).taperLambda, null);
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 80, taperMm: 30 }).uValue.toFixed(3), '0.213');
assert.equal(roofInsulationEstimate({ base, taper, baseMm: 80, taperMm: 30, shared: true }).uValue.toFixed(3), '0.229');

const oldValues = { ...QUICK_ROOF_DEFAULTS, matId: taper.value, plateL: 1250, plateB: 785 };
for (const field of ['baseMatId', 'basePlateL', 'basePlateB']) delete oldValues[field];
const historical = workspaceProject('flachdach', oldValues);
assert.equal(historical.values.baseMatId, SHARED_ROOF_MATERIAL);
assert.equal(historical.values.basePlateL, 1250);
assert.equal(historical.values.basePlateB, 785);

const values = { ...QUICK_ROOF_DEFAULTS, matId: taper.value, basePlateL: 2300, plateB: 800 };
const project = workspaceProject('flachdach', values);
assert.deepEqual(project.values, values);
assert.throws(() => workspaceProject('flachdach', { ...oldValues, baseMatId: base.value }), /Ungültige Dacheingabe/);
assert.throws(() => workspaceProject('flachdach', { ...values, baseMatId: 'unbekannt' }), /Unbekannte Grunddämmung/);
console.log('PASS Bauder layers, DE conductivity thresholds, legacy restoration and independent format round-trip.');

const detailNames = (geometry, material) => bauderRoofDetails(geometry, material).map(detail => detail.name);
const g20 = 'bauder_pir_fa_g20';
const plan = mode => computeRoofGeometry({ length: 6, width: 3, slope: 2, mode, baseThicknessMm: 110 });
assert.deepEqual(detailNames(plan('punkt_planar'), g20), ['BauderPIR KFS G20']);
assert.deepEqual(detailNames(plan('doppelablauf_planar'), g20), ['BauderPIR KFS G20', 'BauderPIR GFS G20']);
assert.deepEqual(detailNames(plan('linie_vorne'), g20), []);
assert.deepEqual(detailNames(plan('doppelablauf_laengs'), g20), []);
assert.deepEqual(detailNames(plan('doppelablauf_planar'), taper.value), []);
const cricket = computeRoofCricket({ drainDistanceM: 6, baseSlopePercent: 2, longitudinalSlopePercent: 2, transverseSlopePercent: 8, baseThicknessMm: 110 });
assert.deepEqual(detailNames(cricket, taper.value), ['BauderPIR T LES']);
assert.deepEqual(detailNames({ valid: false }, g20), []);
console.log('PASS Bauder guidance follows planar lines, material and separate cricket mode.');
