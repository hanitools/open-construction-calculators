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
  return Math.max(quantity>0?1:0, Math.abs(raw-nearest) <= Number.EPSILON*Math.max(1,raw)*4 ? nearest : Math.ceil(raw));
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
  const ratio=stockLength/pieceLength, nearest=Math.round(ratio);
  const piecesPerStock=Math.abs(ratio-nearest)<=Number.EPSILON*Math.max(1,ratio)*4?nearest:Math.floor(ratio);
  if(!Number.isSafeInteger(piecesPerStock)||piecesPerStock<1) throw new RangeError('Invalid pieces per stock');
  const stockCount=packs(orderPieces,piecesPerStock);
  return {netM,orderPieces,piecesPerStock,stockCount,purchasedM:stockCount*stockLength};
}
export function excavation({length,width,depth,bulkingPercent=0}) {
  const inSituM3=pos(length,'length')*pos(width,'width')*pos(depth,'depth');
  return {inSituM3,looseM3:reserve(inSituM3,bulkingPercent)};
}
// Use the decimal values callers entered, including exponent notation emitted
// by Number.toString(), so exact half cents are not lost in binary products.
function decimalParts(value) {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  return { digits: BigInt(whole + fraction), power: Number(exponent) - fraction.length };
}

function roundedLineCents(quantity, unitPrice) {
  const q = decimalParts(nonneg(quantity, 'quantity'));
  const p = decimalParts(nonneg(unitPrice, 'unitPrice'));
  const digits = q.digits * p.digits;
  const power = q.power + p.power + 2;
  if (power >= 0) return digits * 10n ** BigInt(power);
  const divisor = 10n ** BigInt(-power);
  return (digits + divisor / 2n) / divisor;
}

export function materialCosts({items}) {
  if(!Array.isArray(items)||!items.length) throw new TypeError('items must be a non-empty array');
  const lines=items.map(({name,quantity,unitPrice})=>{
    if(typeof name!=='string'||!name.trim()) throw new TypeError('Item name is required');
    const cents=roundedLineCents(quantity,unitPrice);
    if(cents>BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Amount exceeds safe range');
    return {name,quantity,unitPrice,amountCents:Number(cents)};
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

/** Sealant volume for straight rectangular joints, excluding backing material. */
export function jointSealant({lengthM,widthMm,depthMm,cartridgeMl,reservePercent=0}) {
  const netMl=pos(lengthM,'lengthM')*pos(widthMm,'widthMm')*pos(depthMm,'depthMm');
  const orderMl=reserve(netMl,reservePercent);
  const cartridges=packs(orderMl,cartridgeMl);
  return {netMl,orderMl,cartridges,purchasedMl:cartridges*cartridgeMl};
}
/** Wallpaper rolls for a continuous wall run. Doors/windows are not deducted. */
export function wallpaper({wallLengthM,wallHeightM,rollLengthM,rollWidthM,trimMm=0,repeatMm=0,reservePercent=0}) {
  const wallLength=pos(wallLengthM,'wallLengthM'),height=pos(wallHeightM,'wallHeightM');
  const rollLength=pos(rollLengthM,'rollLengthM'),rollWidth=pos(rollWidthM,'rollWidthM');
  const trim=nonneg(trimMm,'trimMm')/1000,repeat=nonneg(repeatMm,'repeatMm')/1000;
  const cutLength=repeat ? packs(height+trim,repeat)*repeat : height+trim;
  if(cutLength>rollLength) throw new RangeError('Cut length exceeds roll length');
  const strips=packs(wallLength,rollWidth),orderStrips=packs(reserve(strips,reservePercent),1);
  const raw=rollLength/cutLength,nearest=Math.round(raw);
  const stripsPerRoll=Math.abs(raw-nearest)<=Number.EPSILON*Math.max(1,raw)*4?nearest:Math.floor(raw);
  if(!Number.isSafeInteger(stripsPerRoll)||stripsPerRoll<1) throw new RangeError('Invalid strips per roll');
  return {netM2:wallLength*height,cutLength,strips,orderStrips,stripsPerRoll,rolls:packs(orderStrips,stripsPerRoll)};
}
/** Decking boards covering a single rectangle without end joints or structural design. */
export function decking({deckLengthM,deckWidthM,boardLengthM,boardWidthMm,gapMm,reservePercent=0}) {
  const length=pos(deckLengthM,'deckLengthM'),width=pos(deckWidthM,'deckWidthM');
  const stock=pos(boardLengthM,'boardLengthM'),face=pos(boardWidthMm,'boardWidthMm')/1000,gap=nonneg(gapMm,'gapMm')/1000;
  if(stock<length) throw new RangeError('Board is shorter than deck run; select longer stock');
  // n boards have n-1 internal gaps.
  const boards=packs(width+gap,face+gap),orderBoards=packs(reserve(boards,reservePercent),1);
  return {netM2:length*width,boards,orderBoards,purchasedM:orderBoards*stock};
}
/** Straight fence run with panels evenly distributed between end posts. */
export function fence({lengthM,maxPanelWidthM,gateWidthM=0,reservePercent=0}) {
  const length=pos(lengthM,'lengthM'),panelWidth=pos(maxPanelWidthM,'maxPanelWidthM'),gate=nonneg(gateWidthM,'gateWidthM');
  if(gate>=length) throw new RangeError('Gate width must be smaller than fence length');
  const netM=length-gate,panels=packs(netM,panelWidth),orderPanels=packs(reserve(panels,reservePercent),1);
  // One gate at the end of a straight run; one extra post closes the gate.
  return {netM,panels,orderPanels,posts:panels+1+(gate>0?1:0),panelWidthM:netM/panels};
}


/** Aggregate skirting length estimate for measured wall runs, not a cut plan. */
export function skirting({wallLengthM,openingLengthM=0,stockLengthM,reservePercent=0}) {
  const wall=pos(wallLengthM,'wallLengthM'),opening=nonneg(openingLengthM,'openingLengthM'),stock=pos(stockLengthM,'stockLengthM');
  if(opening>wall) throw new RangeError('Deductions exceed wall length');
  const netM=wall-opening,orderM=reserve(netM,reservePercent),stockCount=packs(orderM,stock);
  const purchasedM=stockCount*stock;
  if(!Number.isFinite(purchasedM)) throw new RangeError('Quantity overflow');
  return {netM,orderM,stockCount,purchasedM};
}
/** Straight gutter material estimate; spacing must come from the selected system. */
export function gutter({runLengthM,stockLengthM,maxBracketSpacingM,reservePercent=0}) {
  const netM=pos(runLengthM,'runLengthM'),stock=pos(stockLengthM,'stockLengthM'),spacing=pos(maxBracketSpacingM,'maxBracketSpacingM');
  const orderM=reserve(netM,reservePercent),stockCount=packs(orderM,stock);
  const installedSections=packs(netM,stock),connectors=installedSections-1;
  const brackets=packs(netM,spacing)+1,purchasedM=stockCount*stock;
  if(!Number.isSafeInteger(brackets)||!Number.isFinite(purchasedM)) throw new RangeError('Quantity overflow');
  return {netM,orderM,stockCount,purchasedM,connectors,brackets};
}


/** Geometric units per square metre in a regular rectangular grid. */
export function unitsPerSquareMetre({lengthMm,widthMm,jointLengthMm=0,jointWidthMm=0}){
 const length=pos(lengthMm,'lengthMm')+nonneg(jointLengthMm,'jointLengthMm');
 const width=pos(widthMm,'widthMm')+nonneg(jointWidthMm,'jointWidthMm');
 const units=1000000/(length*width);
 if(!Number.isFinite(units)||units<=0)throw new RangeError('Quantity overflow');
 return units;
}
