import {within} from './tile-layout.mjs';
import {ceilQuantity} from './quantity-math.mjs';

export function orientedTileDimensions(widthCm,heightCm,rotate=false) {
  if(!within(widthCm,5,300)||!within(heightCm,5,300)||typeof rotate!=='boolean')return null;
  return rotate?{tileW:heightCm,tileH:widthCm}:{tileW:widthCm,tileH:heightCm};
}

export function tilePlanOptions(layout,{tileW,tileH,reservePercent=10,narrowCutPercent=25,tilesPerBox=0}={}) {
  if(!layout||!Array.isArray(layout.tiles)||!Array.isArray(layout.cuts)
    ||!within(tileW,5,300)||!within(tileH,5,300)||!within(reservePercent,0,30)
    ||!within(narrowCutPercent,1,50)||!Number.isInteger(tilesPerBox)||!within(tilesPerBox,0,1000))return null;
  const cuts=layout.cuts.map(c=>{
    // A full nominal side on a rectangular tile is not a narrow cut.
    const reduced=[];
    if(c.w>0&&c.w<tileW-1e-8)reduced.push({cm:c.w,percent:c.w/tileW*100});
    if(c.h>0&&c.h<tileH-1e-8)reduced.push({cm:c.h,percent:c.h/tileH*100});
    return {narrow:reduced.some(side=>side.percent<narrowCutPercent-1e-8),
      smallestCm:reduced.length?Math.min(...reduced.map(side=>side.cm)):null,
      smallestPercent:reduced.length?Math.min(...reduced.map(side=>side.percent)):null};
  });
  const reduced=cuts.filter(c=>c.smallestCm!==null);
  const rawReserveQuantity=(layout.tiles.length+layout.cuts.length)*(1+reservePercent/100);
  const reserveQuantity=ceilQuantity(rawReserveQuantity);
  const boxes=tilesPerBox>0?ceilQuantity(rawReserveQuantity/tilesPerBox):null;
  const orderQuantity=boxes===null?reserveQuantity:boxes*tilesPerBox;
  return {cuts,narrowCount:cuts.filter(c=>c.narrow).length,
    smallestCutCm:reduced.length?Math.min(...reduced.map(c=>c.smallestCm)):null,
    smallestCutPercent:reduced.length?Math.min(...reduced.map(c=>c.smallestPercent)):null,
    rawReserveQuantity,reserveQuantity,boxes,orderQuantity,boxExtra:orderQuantity-reserveQuantity};
}
