import {ceilQuantity} from './quantity-math.mjs';

export const QUANTITY_BREAKDOWN_VERSION='quantity-explanation-2026-11-01-v1';

/** Explain an existing result without rounding its intermediate consumption values. */
export function quantityBreakdown({net,reservePercent=0,orderQuantity,packageSize=1,unit,orderUnit,source,basis,allowanceLabel='Reserve',quantityLabel='Gerundete Menge'}) {
  if (![net,reservePercent,orderQuantity,packageSize].every(n=>typeof n==='number'&&Number.isFinite(n)) || net<0 || reservePercent<0 || orderQuantity<0 || packageSize<=0 || !unit || !orderUnit || !source || !basis || ![allowanceLabel,quantityLabel].every(label=>typeof label==='string'&&label.length>0&&label.length<=80)) return null;
  const reserve=net*reservePercent/100;
  const target=net+reserve;
  const supplied=orderQuantity*packageSize;
  if(![reserve,target,supplied].every(Number.isFinite)||ceilQuantity(target,packageSize)===null)return null;
  const tolerance=16*Number.EPSILON*Math.max(1,target,supplied);
  if(supplied+tolerance<target)return null;
  const roundingExtra=Math.max(0,supplied-target);
  return {version:QUANTITY_BREAKDOWN_VERSION,net,reservePercent,reserve,target,orderQuantity,packageSize,supplied,roundingExtra:roundingExtra<=tolerance?0:roundingExtra,unit,orderUnit,source,basis,allowanceLabel,quantityLabel};
}

const number=value=>value.toLocaleString('de-DE',{maximumFractionDigits:4});
export function quantityBreakdownText(q) {
  if(!q)return '';
  return `Nettobedarf ${number(q.net)} ${q.unit}; ${q.allowanceLabel||'Reserve'} ${number(q.reservePercent)} % = ${number(q.reserve)} ${q.unit}; ${q.allowanceLabel&&q.allowanceLabel!=='Reserve'?'Bedarf mit Zuschlag':'Bedarf mit Reserve'} ${number(q.target)} ${q.unit}; ${(q.quantityLabel||'Gerundete Menge').toLocaleLowerCase('de-DE')} ${number(q.orderQuantity)} ${q.orderUnit} = ${number(q.supplied)} ${q.unit}; Rundungsüberschuss ${number(q.roundingExtra)} ${q.unit}. Ansatz: ${q.source}. ${q.basis}`;
}
