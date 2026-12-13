import {test} from 'node:test';
import assert from 'node:assert/strict';
import {concrete,screed,masonry,paving,paint,timber,excavation,materialCosts} from './index.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('concrete: volume and reserve',()=>{const r=concrete({length:5,width:4,thickness:.15,reservePercent:10}); near(r.netM3,3);near(r.orderM3,3.3)});
test('screed: thickness conversion and bags',()=>{const r=screed({area:20,thicknessMm:50,kgPerM2PerCm:20,bagKg:25,reservePercent:5});assert.equal(r.bags,84);assert.equal(r.purchasedKg,2100)});
test('masonry: subtract openings and round up',()=>assert.equal(masonry({wallArea:20,openingArea:3,blocksPerM2:12,reservePercent:7}).orderBlocks,219));
test('masonry: reject excessive openings',()=>assert.throws(()=>masonry({wallArea:2,openingArea:3,blocksPerM2:12}),RangeError));
test('paving: separate volume and count',()=>{const r=paving({area:30,stonesPerM2:10,reservePercent:5,layerThicknessM:.15});assert.equal(r.orderStones,315);near(r.compactedLayerM3,4.5)});
test('paint: coats and whole containers',()=>{const r=paint({area:100,openingArea:20,coats:2,coverageM2PerL:8,containerL:10});assert.equal(r.netL,20);assert.equal(r.containers,2)});
test('paint: reject fractional coats',()=>assert.throws(()=>paint({area:10,coats:1.5,coverageM2PerL:8,containerL:10}),RangeError));
test('timber: whole stock lengths',()=>{const r=timber({pieceLength:2,pieceCount:7,stockLength:5});assert.equal(r.stockCount,4);assert.equal(r.purchasedM,20)});
test('timber: reject pieces longer than stock',()=>assert.throws(()=>timber({pieceLength:6,pieceCount:4,stockLength:5}),RangeError));
test('excavation: loose volume is distinct',()=>{const r=excavation({length:4,width:5,depth:1.5,bulkingPercent:20});near(r.inSituM3,30);near(r.looseM3,36)});
test('costs: round each line to cents',()=>{const r=materialCosts({items:[{name:'A',quantity:3,unitPrice:1.23},{name:'B',quantity:2,unitPrice:2.99}]});assert.equal(r.totalCents,967)});
test('invalid and nonfinite input',()=>{for(const x of [0,-1,NaN,Infinity,'2'])assert.throws(()=>concrete({length:x,width:2,thickness:1}),RangeError)});

import {plaster,insulationBoards,thermalResistance,bulkAggregate,membraneRolls,floorCovering} from './index.js';
test('plaster: net area, layer thickness and bag rounding',()=>{const r=plaster({area:40,openingArea:10,thicknessMm:10,kgPerM2PerMm:1.2,bagKg:25,reservePercent:5});near(r.netKg,360);assert.equal(r.bags,16)});
test('insulation: boards and whole packs',()=>{const r=insulationBoards({area:10,boardLengthM:1,boardWidthM:.5,boardsPerPack:6,thicknessMm:100,reservePercent:5});assert.equal(r.boards,21);assert.equal(r.packages,4);near(r.netM3,1)});
test('insulation: invalid pack count',()=>assert.throws(()=>insulationBoards({area:10,boardLengthM:1,boardWidthM:.5,boardsPerPack:2.5,thicknessMm:100}),RangeError));
test('thermal estimate: homogeneous layer and surface resistances',()=>{const r=thermalResistance({thicknessMm:100,lambdaWmK:.04,otherResistance:0,rsi:.13,rse:.04});near(r.totalResistance,2.67);near(r.uValue,1/2.67)});
test('thermal estimate: rejects zero conductivity',()=>assert.throws(()=>thermalResistance({thicknessMm:100,lambdaWmK:0,rsi:.13,rse:.04}),RangeError));
test('aggregate: loose volume and mass',()=>{const r=bulkAggregate({area:20,thicknessMm:100,looseFactor:1.2,bulkDensityKgM3:1500,reservePercent:10});near(r.compactedLayerM3,2);near(r.looseM3,2.64);near(r.orderTonnes,3.96)});
test('aggregate: rejects invalid loose factor',()=>assert.throws(()=>bulkAggregate({area:20,thicknessMm:100,looseFactor:.5,bulkDensityKgM3:1500}),RangeError));
test('membrane: effective coverage and roll count',()=>{const r=membraneRolls({area:30,rollLengthM:10,rollWidthM:1,endLapM:.1,sideLapM:.1});near(r.effectiveRollM2,8.91);assert.equal(r.rolls,4)});
test('membrane: excessive overlap rejected',()=>assert.throws(()=>membraneRolls({area:30,rollLengthM:10,rollWidthM:1,sideLapM:1}),RangeError));
test('flooring: packs and overage',()=>{const r=floorCovering({area:25,openingArea:2,packM2:2,reservePercent:10});near(r.orderM2,25.3);assert.equal(r.packages,13)});
import {jointSealant,wallpaper,decking,fence} from './index.js';
test('joint sealant: m × mm × mm gives ml',()=>{const r=jointSealant({lengthM:12,widthMm:8,depthMm:5,cartridgeMl:310,reservePercent:10});near(r.netMl,480);near(r.orderMl,528);assert.equal(r.cartridges,2)});
test('wallpaper: full-width drops and repeat',()=>{const r=wallpaper({wallLengthM:5,wallHeightM:2.5,rollLengthM:10.05,rollWidthM:.53,trimMm:50,repeatMm:640});near(r.cutLength,2.56);assert.equal(r.strips,10);assert.equal(r.stripsPerRoll,3);assert.equal(r.rolls,4)});
test('wallpaper: reject insufficient roll length',()=>assert.throws(()=>wallpaper({wallLengthM:5,wallHeightM:2.5,rollLengthM:2,rollWidthM:.53}),RangeError));
test('decking: internal gaps and counts',()=>{const r=decking({deckLengthM:3,deckWidthM:1,boardLengthM:3.6,boardWidthMm:145,gapMm:5,reservePercent:10});assert.equal(r.boards,7);assert.equal(r.orderBoards,8);near(r.purchasedM,28.8)});
test('decking: enforce stock length',()=>assert.throws(()=>decking({deckLengthM:4,deckWidthM:1,boardLengthM:3.6,boardWidthMm:145,gapMm:5}),RangeError));
test('fence: end gate and panel spacing',()=>{const r=fence({lengthM:10,maxPanelWidthM:2,gateWidthM:1,reservePercent:10});assert.equal(r.panels,5);assert.equal(r.orderPanels,6);assert.equal(r.posts,7);near(r.panelWidthM,1.8)});
test('fence: reject full length gate',()=>assert.throws(()=>fence({lengthM:5,maxPanelWidthM:2,gateWidthM:5}),RangeError));

import {skirting,gutter} from './index.js';
test('skirting: deductions, reserve and stock lengths',()=>{const r=skirting({wallLengthM:18,openingLengthM:2,stockLengthM:2.5,reservePercent:5});near(r.netM,16);near(r.orderM,16.8);assert.equal(r.stockCount,7);near(r.purchasedM,17.5)});
test('skirting: full deduction allowed, excessive deduction rejected',()=>{assert.equal(skirting({wallLengthM:3,openingLengthM:3,stockLengthM:2}).stockCount,0);assert.throws(()=>skirting({wallLengthM:3,openingLengthM:4,stockLengthM:2}),RangeError)});
test('gutter: stock reserve, connectors and nominal brackets',()=>{const r=gutter({runLengthM:12,stockLengthM:3,maxBracketSpacingM:.5,reservePercent:5});assert.equal(r.stockCount,5);assert.equal(r.connectors,3);assert.equal(r.brackets,25)});
test('gutter: partial stock and spacing round up',()=>{const r=gutter({runLengthM:3.1,stockLengthM:3,maxBracketSpacingM:.5});assert.equal(r.stockCount,2);assert.equal(r.connectors,1);assert.equal(r.brackets,8)});
test('gutter: invalid spacing rejected',()=>assert.throws(()=>gutter({runLengthM:12,stockLengthM:3,maxBracketSpacingM:0}),RangeError));
test('timber: decimal stock ratio should not undercount',()=>assert.equal(timber({pieceLength:.1,pieceCount:3,stockLength:.3}).stockCount,1));
test('positive sub-epsilon quantity requires one pack',()=>assert.equal(floorCovering({area:1e-20,packM2:1}).packages,1));

import {unitsPerSquareMetre} from './index.js';
test('format helper: nominal 200 × 100 mm gives 50 units per m²',()=>near(unitsPerSquareMetre({lengthMm:200,widthMm:100}),50));
test('format helper: joints reduce quantity per square metre',()=>near(unitsPerSquareMetre({lengthMm:200,widthMm:100,jointLengthMm:3,jointWidthMm:3}),1e6/(203*103)));
test('format helper: invalid sizes or joint dimensions rejected',()=>{assert.throws(()=>unitsPerSquareMetre({lengthMm:0,widthMm:100}),RangeError);assert.throws(()=>unitsPerSquareMetre({lengthMm:200,widthMm:100,jointWidthMm:-1}),RangeError)});
test('acceptance: wallpaper 18m, 2.5m height, 9 rolls without and 12 with allowance',()=>{const input={wallLengthM:18,wallHeightM:2.5,rollLengthM:10.05,rollWidthM:.53};assert.equal(wallpaper(input).rolls,9);const r=wallpaper({...input,trimMm:50,reservePercent:5});assert.equal(r.rolls,12);assert.equal(r.stripsPerRoll,3)});
test('acceptance: concrete 5 × 4 × 0.15 with 5% reserve',()=>near(concrete({length:5,width:4,thickness:.15,reservePercent:5}).orderM3,3.15));
test('acceptance: 50m² paint, two coats, 8m²/l',()=>{const r=paint({area:50,coats:2,coverageM2PerL:8,containerL:10});near(r.netL,12.5);assert.equal(r.containers,2)});
test('acceptance: paving 20m², 50 per m², 5% reserve',()=>assert.equal(paving({area:20,stonesPerM2:50,reservePercent:5}).orderStones,1050));
test('acceptance: floor 20m² in 2.5m² packs plus 10%',()=>assert.equal(floorCovering({area:20,packM2:2.5,reservePercent:10}).packages,9));
test('acceptance: masonry 10m², 12/m² plus 5%',()=>assert.equal(masonry({wallArea:10,blocksPerM2:12,reservePercent:5}).orderBlocks,126));
test('acceptance: U value 100mm 0.035 conductivity plus 0.40 resistance',()=>near(thermalResistance({thicknessMm:100,lambdaWmK:.035,otherResistance:.4,rsi:.13,rse:.04}).uValue,1/(.1/.035+.4+.13+.04)));

test('material costs round decimal half cents per line even for large or exponential inputs', () => {
  const items = [
    { name: 'Large half cent', quantity: 1, unitPrice: 100.005 },
    { name: 'Half cent lost by binary multiplication', quantity: 1, unitPrice: 10.075 },
    { name: 'Large half cent lost by binary multiplication', quantity: 1, unitPrice: 128.015 },
    { name: 'Product half cent', quantity: 0.3, unitPrice: 4.25 },
    { name: 'Just below half', quantity: 1, unitPrice: 100.004999999999 },
    { name: 'Exponential notation', quantity: 1e-8, unitPrice: 5e5 },
  ];
  const result = materialCosts({ items });
  assert.deepEqual(result.lines.map(line => line.amountCents), [10001, 1008, 12802, 128, 10000, 1]);
  assert.equal(result.totalCents, 33940);
  assert.throws(() => materialCosts({ items: [{ name: 'Overflow', quantity: 1e21, unitPrice: 1 }] }),
    /safe range/);
});
