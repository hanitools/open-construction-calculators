import test from 'node:test';
import assert from 'node:assert/strict';
import {FEE_TABLE,BUILDING_PHASES,hoaiExample,calculateHoai,normalizeHoai,readHoai,anonymousHoai} from './hani-plan-hoai.js';
test('official fixture €500000 zone III lower €62900 upper €78449 middle €70674.50',()=>{const r=calculateHoai(hoaiExample());assert.deepEqual([r.fullLowerCents,r.fullUpperCents,r.fullMiddleCents],[6290000,7844900,7067450]);assert.equal(r.netCents,7420823)});
test('phases 1–4 are 27% and give correct endpoints',()=>{const r=calculateHoai({...hoaiExample(),phases:[1,2,3,4]});assert.equal(r.share,27);assert.equal(r.phaseLowerCents,1698300);assert.equal(r.phaseUpperCents,2118123)});
test('linear interpolation from €300000 to €500000, zone III midpoint support',()=>{const r=calculateHoai({...hoaiExample(),eligibleCosts:400000});assert.equal(r.fullLowerCents,5144050);assert.equal(r.fullUpperCents,6415650)});
test('all 20 table support rows and all five zones reproduce their exact endpoints',()=>{assert.equal(FEE_TABLE.length,20);for(const row of FEE_TABLE)for(let zone=1;zone<=5;zone++){const r=calculateHoai({...hoaiExample(),eligibleCosts:row[0],zone});assert.equal(r.fullLowerCents,row[zone]*100);assert.equal(r.fullUpperCents,row[zone+1]*100)}});
test('reject outside table, no phase, duplicate phases and invalid rates',()=>{for(const p of [{eligibleCosts:24999},{eligibleCosts:25000001},{phases:[]},{phases:[1,1]},{rate:'other'},{zone:6}])assert.throws(()=>calculateHoai({...hoaiExample(),...p}))});
test('building phases total 100, JSON retains phases and removes private name in share',()=>{assert.equal(BUILDING_PHASES.reduce((a,b)=>a+b),100);const p={...hoaiExample(),projekt:'Private name',eligibleCosts:'500000,00',phases:[3,1]};assert.deepEqual(readHoai(JSON.stringify(p)),normalizeHoai(p));assert.equal(anonymousHoai(p).projekt,'Hani Plan')});

import {hoaiTransfer,readHoaiTransfer} from './hani-plan-hoai.js';
test('proposal handoff transfers only eligible cost value within table range',()=>{const p=hoaiTransfer(39000000);assert.deepEqual(p,{version:1,eligibleCosts:390000});assert.deepEqual(readHoaiTransfer(JSON.stringify(p)),p);assert.throws(()=>hoaiTransfer(2499999));assert.throws(()=>readHoaiTransfer('{"version":1,"eligibleCosts":390000,"name":"private"}'))});
