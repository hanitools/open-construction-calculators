import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyMaterialList,appendMaterialRows,readMaterialList,estimateMaterialRows,toSupplierComparison,loadStoredMaterialList,saveStoredMaterialList,MATERIAL_LIST_KEY,MAX_MATERIAL_ROWS} from './material-list.js';
const row={name:'Beton',quantity:3.15,unit:'m³',note:'',source:'concrete'};
test('append preserves separate positions and list title',()=>{const p=appendMaterialRows({...emptyMaterialList(),name:'Baustelle'},[row,row]);assert.equal(p.rows.length,2);assert.equal(p.name,'Baustelle')});
test('project round trip preserves quantity precision',()=>{const p=appendMaterialRows(emptyMaterialList(),[{...row,quantity:3.154987}]);assert.deepEqual(readMaterialList(JSON.stringify(p)),p)});
test('concrete transfers order volume and not net volume',()=>assert.deepEqual(estimateMaterialRows('concrete',{}, {netM3:3,orderM3:3.15}),[row]));
test('multiple material outputs retain units',()=>{const rows=estimateMaterialRows('fence',{}, {orderPanels:6,posts:7},'en');assert.equal(rows.length,2);assert.equal(rows[0].unit,'pcs');assert.equal(rows[1].quantity,7)});
test('does not turn U value or cost into physical material',()=>{assert.deepEqual(estimateMaterialRows('thermalResistance',{}, {uValue:.2}),[]);assert.deepEqual(estimateMaterialRows('materialCosts',{}, {total:23}),[])});
test('empty supplier prices remain missing and quantity rounding explicit',()=>{const p=appendMaterialRows(emptyMaterialList(),[{...row,quantity:3.15487}]);const r=toSupplierComparison(p);assert.equal(r.items[0].quantity,'3.155');assert.equal(r.items[0].priceA,'');assert.equal(r.items[0].priceB,'')});
test('invalid quantities and too many rows rejected',()=>{assert.throws(()=>appendMaterialRows(emptyMaterialList(),[{...row,quantity:-1}]),RangeError);assert.throws(()=>appendMaterialRows(emptyMaterialList(),Array(MAX_MATERIAL_ROWS+1).fill(row)),RangeError)});
test('local storage uses the list-specific key',()=>{let map=new Map();const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};assert.deepEqual(loadStoredMaterialList(storage),emptyMaterialList());const p=appendMaterialRows(emptyMaterialList(),[row]);saveStoredMaterialList(storage,p);assert.ok(map.has(MATERIAL_LIST_KEY));assert.deepEqual(loadStoredMaterialList(storage),p)});

test('calculated quantities omit floating point display artifacts',()=>assert.equal(estimateMaterialRows('concrete',{}, {orderM3:3.1500000000000004})[0].quantity,3.15));

test('skirting transfer includes stock length',()=>{const rows=estimateMaterialRows('skirting',{stockLengthM:2.5},{stockCount:7});assert.equal(rows[0].quantity,7);assert.equal(rows[0].note,'2.5 m je Einheit')});
test('gutter transfer includes three separate positions and no reserve on fittings',()=>{const rows=estimateMaterialRows('gutter',{stockLengthM:3},{stockCount:5,connectors:3,brackets:25},'en');assert.deepEqual(rows.map(r=>r.quantity),[5,3,25]);assert.ok(rows[1].name.includes('excl. reserve'))});

import {materialCountLabel,materialSourceLabel} from './material-list.js';
test('material list singular and plural are localized',()=>{assert.equal(materialCountLabel(1),'1 Position');assert.equal(materialCountLabel(2),'2 Positionen');assert.equal(materialCountLabel(1,'en'),'1 item')});
test('source identifiers remain stored while display labels are translated',()=>{assert.equal(materialSourceLabel('timber-cut'),'Holz-Zuschnitt');assert.equal(materialSourceLabel('timber-cut','en'),'Timber cutting plan');assert.equal(materialSourceLabel('custom-source'),'custom-source')});
