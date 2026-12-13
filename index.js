// All linear dimensions are in metres unless explicitly marked otherwise.
// Material factors must be supplied by the caller for the project in question.
function number(value, name, {min = 0, positive = false} = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || (positive && value <= 0)) {
    throw new RangeError(name + ' must be a finite ' + (positive ? 'positive' : 'non-negative') + ' number');
  }
  return value;
}
const pos = (v, n) => number(v, n, {positive:true});
const nonneg = (v,n) => number(v,n);
function net(area, openings=0) {
  pos(area,'area'); nonneg(openings,'openings');
  if (openings > area) throw new RangeError('Openings exceed area');
  return area-openings;
}
function reserve(quantity, percent=0) {
  nonneg(quantity,'quantity'); nonneg(percent,'reservePercent');
  const total = quantity*(1+percent/100);
  if (!Number.isFinite(total)) throw new RangeError('Quantity overflow');
  return total;
}
function packs(quantity, size) {
  pos(size,'packSize'); nonneg(quantity,'quantity');
  // Suppress floating-point artefacts only at integer boundaries.
  const raw = quantity/size;
  const nearest = Math.round(raw);
  if (!Number.isFinite(raw) || raw > Number.MAX_SAFE_INTEGER) throw new RangeError('Package count exceeds safe range');
  return Math.max(0, Math.abs(raw-nearest) <= Number.EPSILON*Math.max(1,raw)*4 ? nearest : Math.ceil(raw));
}
export function concrete({length,width,thickness,reservePercent=0}) {
  const netM3=pos(length,'length')*pos(width,'width')*pos(thickness,'thickness');
  return {netM3,orderM3:reserve(netM3,reservePercent)};
}
export function screed({area,thicknessMm,kgPerM2PerCm,bagKg,reservePercent=0}) {
  const netKg=pos(area,'area')*pos(thicknessMm,'thicknessMm')/10*pos(kgPerM2PerCm,'kgPerM2PerCm');
  const orderKg=reserve(netKg,reservePercent), bags=packs(orderKg,bagKg);
  return {netKg,orderKg,bags,purchasedKg:bags*bagKg};
}
export function masonry({wallArea,openingArea=0,blocksPerM2,reservePercent=0}) {
  const netM2=net(wallArea,openingArea), netBlocks=netM2*pos(blocksPerM2,'blocksPerM2');
  return {netM2,netBlocks,orderBlocks:packs(reserve(netBlocks,reservePercent),1)};
}
export function paving({area,stonesPerM2,reservePercent=0,layerThicknessM=0}) {
  pos(area,'area'); nonneg(layerThicknessM,'layerThicknessM');
  const netStones=area*pos(stonesPerM2,'stonesPerM2');
  return {netStones,orderStones:packs(reserve(netStones,reservePercent),1),compactedLayerM3:area*layerThicknessM};
}
export function paint({area,openingArea=0,coats,coverageM2PerL,containerL,reservePercent=0}) {
  pos(coats,'coats'); if(!Number.isInteger(coats)) throw new RangeError('coats must be an integer');
  const netM2=net(area,openingArea), netL=netM2*coats/pos(coverageM2PerL,'coverageM2PerL');
  const orderL=reserve(netL,reservePercent), containers=packs(orderL,containerL);
  return {netM2,netL,orderL,containers,purchasedL:containers*containerL};
}
export function timber({pieceLength,pieceCount,stockLength,reservePercent=0}) {
  pos(pieceLength,'pieceLength'); pos(pieceCount,'pieceCount'); pos(stockLength,'stockLength');
  if(!Number.isSafeInteger(pieceCount)) throw new RangeError('pieceCount must be an integer');
  if(pieceLength>stockLength) throw new RangeError('Required piece exceeds available stock length');
  const netM=pieceLength*pieceCount, orderPieces=packs(reserve(pieceCount,reservePercent),1);
  const piecesPerStock=Math.floor(stockLength/pieceLength);
  const stockCount=packs(orderPieces,piecesPerStock);
  return {netM,orderPieces,piecesPerStock,stockCount,purchasedM:stockCount*stockLength};
}
export function excavation({length,width,depth,bulkingPercent=0}) {
  const inSituM3=pos(length,'length')*pos(width,'width')*pos(depth,'depth');
  return {inSituM3,looseM3:reserve(inSituM3,bulkingPercent)};
}
export function materialCosts({items}) {
  if(!Array.isArray(items)||!items.length) throw new TypeError('items must be a non-empty array');
  const lines=items.map(({name,quantity,unitPrice})=>{
    if(typeof name!=='string'||!name.trim()) throw new TypeError('Item name is required');
    const amount=nonneg(quantity,'quantity')*nonneg(unitPrice,'unitPrice');
    if(!Number.isFinite(amount)||amount*100>Number.MAX_SAFE_INTEGER) throw new RangeError('Amount exceeds safe range');
    return {name,quantity,unitPrice,amountCents:Math.round((amount+Number.EPSILON)*100)};
  });
  const totalCents=lines.reduce((sum,line)=>sum+line.amountCents,0);
  if(!Number.isSafeInteger(totalCents)) throw new RangeError('Total exceeds safe range');
  return {lines,totalCents,total:totalCents/100};
}

// Additional preliminary estimates; all factors are project inputs.
export function plaster({area,openingArea=0,thicknessMm,kgPerM2PerMm,bagKg,reservePercent=0}) {
  const netM2=net(area,openingArea);
  const netKg=netM2*pos(thicknessMm,'thicknessMm')*pos(kgPerM2PerMm,'kgPerM2PerMm');
  const orderKg=reserve(netKg,reservePercent),bags=packs(orderKg,bagKg);
  return {netM2,netKg,orderKg,bags,purchasedKg:bags*bagKg};
}
export function insulationBoards({area,openingArea=0,boardLengthM,boardWidthM,boardsPerPack,thicknessMm,reservePercent=0}) {
  const netM2=net(area,openingArea),boardM2=pos(boardLengthM,'boardLengthM')*pos(boardWidthM,'boardWidthM');
  pos(boardsPerPack,'boardsPerPack');
  if(!Number.isSafeInteger(boardsPerPack)) throw new RangeError('boardsPerPack must be a positive integer');
  const orderM2=reserve(netM2,reservePercent),boards=packs(orderM2,boardM2),packages=packs(boards,boardsPerPack);
  return {netM2,orderM2,boards,packages,purchasedM2:packages*boardsPerPack*boardM2,netM3:netM2*pos(thicknessMm,'thicknessMm')/1000};
}
export function thermalResistance({thicknessMm,lambdaWmK,otherResistance=0,rsi,rse}) {
  const insulationResistance=pos(thicknessMm,'thicknessMm')/1000/pos(lambdaWmK,'lambdaWmK');
  const totalResistance=insulationResistance+nonneg(otherResistance,'otherResistance')+nonneg(rsi,'rsi')+nonneg(rse,'rse');
  if(!Number.isFinite(totalResistance)||totalResistance<=0) throw new RangeError('Invalid thermal resistance');
  return {insulationResistance,totalResistance,uValue:1/totalResistance};
}
export function bulkAggregate({area,thicknessMm,looseFactor,bulkDensityKgM3,reservePercent=0}) {
  const compactedLayerM3=pos(area,'area')*pos(thicknessMm,'thicknessMm')/1000;
  if (pos(looseFactor,'looseFactor')<1) throw new RangeError('Loose volume factor must be at least 1');
  const looseM3=reserve(compactedLayerM3*looseFactor,reservePercent);
  const orderKg=looseM3*pos(bulkDensityKgM3,'bulkDensityKgM3');
  if(!Number.isFinite(orderKg)) throw new RangeError('Mass overflow');
  return {compactedLayerM3,looseM3,orderKg,orderTonnes:orderKg/1000};
}
export function membraneRolls({area,rollLengthM,rollWidthM,endLapM=0,sideLapM=0,reservePercent=0}) {
  const netM2=pos(area,'area');
  const length=pos(rollLengthM,'rollLengthM'), width=pos(rollWidthM,'rollWidthM');
  nonneg(endLapM,'endLapM');nonneg(sideLapM,'sideLapM');
  if(endLapM>=length||sideLapM>=width) throw new RangeError('Overlap must be smaller than roll dimensions');
  const effectiveRollM2=(length-endLapM)*(width-sideLapM);
  const orderM2=reserve(netM2,reservePercent),rolls=packs(orderM2,effectiveRollM2);
  return {netM2,orderM2,effectiveRollM2,rolls,purchasedM2:rolls*length*width};
}
export function floorCovering({area,openingArea=0,packM2,reservePercent=0}) {
  const netM2=net(area,openingArea),orderM2=reserve(netM2,reservePercent),packages=packs(orderM2,packM2);
  return {netM2,orderM2,packages,purchasedM2:packages*packM2};
}
