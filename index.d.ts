export interface ReserveInput { reservePercent?: number }
export declare function concrete(input:ReserveInput & {length:number;width:number;thickness:number}):{netM3:number;orderM3:number};
export declare function screed(input:ReserveInput & {area:number;thicknessMm:number;kgPerM2PerCm:number;bagKg:number}):{netKg:number;orderKg:number;bags:number;purchasedKg:number};
export declare function masonry(input:ReserveInput & {wallArea:number;openingArea?:number;blocksPerM2:number}):{netM2:number;netBlocks:number;orderBlocks:number};
export declare function paving(input:ReserveInput & {area:number;stonesPerM2:number;layerThicknessM?:number}):{netStones:number;orderStones:number;compactedLayerM3:number};
export declare function paint(input:ReserveInput & {area:number;openingArea?:number;coats:number;coverageM2PerL:number;containerL:number}):{netM2:number;netL:number;orderL:number;containers:number;purchasedL:number};
export declare function timber(input:ReserveInput & {pieceLength:number;pieceCount:number;stockLength:number}):{netM:number;orderPieces:number;piecesPerStock:number;stockCount:number;purchasedM:number};
export declare function excavation(input:{length:number;width:number;depth:number;bulkingPercent?:number}):{inSituM3:number;looseM3:number};
export declare function materialCosts(input:{items:{name:string;quantity:number;unitPrice:number}[]}):{lines:{name:string;quantity:number;unitPrice:number;amountCents:number}[];totalCents:number;total:number};
export declare function plaster(input:ReserveInput & {area:number;openingArea?:number;thicknessMm:number;kgPerM2PerMm:number;bagKg:number}):{netM2:number;netKg:number;orderKg:number;bags:number;purchasedKg:number};
export declare function insulationBoards(input:ReserveInput & {area:number;openingArea?:number;boardLengthM:number;boardWidthM:number;boardsPerPack:number;thicknessMm:number}):{netM2:number;orderM2:number;boards:number;packages:number;purchasedM2:number;netM3:number};
export declare function thermalResistance(input:{thicknessMm:number;lambdaWmK:number;otherResistance?:number;rsi:number;rse:number}):{insulationResistance:number;totalResistance:number;uValue:number};
export declare function bulkAggregate(input:ReserveInput & {area:number;thicknessMm:number;looseFactor:number;bulkDensityKgM3:number}):{compactedLayerM3:number;looseM3:number;orderKg:number;orderTonnes:number};
export declare function membraneRolls(input:ReserveInput & {area:number;rollLengthM:number;rollWidthM:number;endLapM?:number;sideLapM?:number}):{netM2:number;orderM2:number;effectiveRollM2:number;rolls:number;purchasedM2:number};
export declare function floorCovering(input:ReserveInput & {area:number;openingArea?:number;packM2:number}):{netM2:number;orderM2:number;packages:number;purchasedM2:number};
export declare function jointSealant(input:ReserveInput & {lengthM:number;widthMm:number;depthMm:number;cartridgeMl:number}):{netMl:number;orderMl:number;cartridges:number;purchasedMl:number};
export declare function wallpaper(input:ReserveInput & {wallLengthM:number;wallHeightM:number;rollLengthM:number;rollWidthM:number;trimMm?:number;repeatMm?:number}):{netM2:number;cutLength:number;strips:number;orderStrips:number;stripsPerRoll:number;rolls:number};
export declare function decking(input:ReserveInput & {deckLengthM:number;deckWidthM:number;boardLengthM:number;boardWidthMm:number;gapMm:number}):{netM2:number;boards:number;orderBoards:number;purchasedM:number};
export declare function fence(input:ReserveInput & {lengthM:number;maxPanelWidthM:number;gateWidthM?:number}):{netM:number;panels:number;orderPanels:number;posts:number;panelWidthM:number};
