import test from 'node:test';
import assert from 'node:assert/strict';
import {drywallAreaEstimate,drywallFillerEstimate} from '../src/lib/calculators/drywall.mjs';
import {calculatorDefaults,parseCalculatorProject,serializeCalculatorProject} from '../src/lib/calculators/calculator-project.mjs';
const base={grossAreaM2:25,heightM:2.5,layers:1,plateLengthM:2.5,reservePercent:5};
test('Trennwand W111 bleibt unverändert: 17 Platten bei 25 m², 2,5 m Plattenlänge',()=>{
 const r=drywallAreaEstimate(base);
 assert.equal(r.boardAreaM2,50);assert.equal(r.boardCount,17);assert.equal(r.cwLengthM,42.5);assert.equal(r.uwLengthM,20);
});
test('Vorsatzschale: nur eine beplankte Seite, gleiches Ständerwerk',()=>{
 const r=drywallAreaEstimate({...base,sides:1});
 assert.equal(r.boardAreaM2,25);assert.equal(r.boardCount,9);assert.equal(r.cwLengthM,42.5);assert.equal(r.uwLengthM,20);
});
test('zweilagige Vorsatzschale entspricht Flächenbedarf der einlagigen Trennwand',()=>{
 assert.equal(drywallAreaEstimate({...base,sides:1,layers:2}).boardCount,drywallAreaEstimate(base).boardCount);
});
test('Öffnungsabzug, Reserven und Dämmung für Vorsatzschalen',()=>{
 const r=drywallAreaEstimate({...base,sides:1,openingsAreaM2:5});
 assert.equal(r.netAreaM2,20);assert.equal(r.boardAreaWithReserveM2,21);assert.equal(r.boardCount,7);assert.equal(r.closedBoardCount,9);assert.equal(r.insulationAreaM2,21);
 assert.equal(drywallAreaEstimate({...base,sides:3}),null);
});
test('Vorsatzschale erfindet keinen Hersteller-Spachtelwert, eigener Wert wird akzeptiert',()=>{
 assert.equal(drywallFillerEstimate(25,'lining1'),null);assert.equal(drywallFillerEstimate(25,'lining2',.4).quantityKg,10);
 assert.equal(drywallFillerEstimate(25,'w111').quantityKg,13);
});
test('Projektformat unterstützt neue Systeme und erhält alte W112 Entwürfe',()=>{
 const defaults=calculatorDefaults('trockenbau-rechner');assert.equal(defaults.klasse,'w111');
 for(const klasse of ['w112','lining1','lining2']){
  const data={...defaults,klasse};
  assert.deepEqual(parseCalculatorProject(serializeCalculatorProject('trockenbau-rechner',data),'trockenbau-rechner'),data);
 }
});
test('Abnahmewert: 25 m² W111, Platten 1,25 × 2 m und 5% Reserve ergeben 21 Stück',()=>{
 assert.equal(drywallAreaEstimate({...base,plateLengthM:2}).boardCount,21);
});
