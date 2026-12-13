// Exact decimal arithmetic for estimates in EUR, rounding half-up to cents.
// Quantity up to 3 decimal places, unit price up to 4 decimal places.
const LIMIT = 1000000n;
function scaled(value, places, label, max = LIMIT) {
  const raw=String(value??'').trim().replace(',','.');
  if(!/^\d+(?:\.\d+)?$/.test(raw)) throw new RangeError(label+' must be non-negative decimal');
  const [whole, frac='']=raw.split('.');
  if(frac.length>places||whole.length>10)throw new RangeError(label+' has too many digits');
  const factor=10n**BigInt(places);
  const result=BigInt(whole)*factor+BigInt(frac.padEnd(places,'0')||'0');
  if(result>max*factor)throw new RangeError(label+' exceeds limit');
  return result;
}
function boundedText(value,max,label){
  if(typeof value!=='string'||!value.trim()||value.length>max)throw new RangeError(label+' is invalid');
  return value.trim();
}
const halfUp=(num,den)=> (num+den/2n)/den;
const toNumber=value=>{if(value>BigInt(Number.MAX_SAFE_INTEGER))throw new RangeError('Amount exceeds safe range');return Number(value)};
export const MAX_COMPARISON_ROWS=100;

export function normalizeComparison(data){
  if(!data||typeof data!=='object'||!Array.isArray(data.items)||!data.items.length||data.items.length>MAX_COMPARISON_ROWS)throw new RangeError('Invalid material list');
  const items=data.items.map((row,i)=>{
    if(!row||typeof row!=='object'||Array.isArray(row))throw new RangeError('Invalid material row');
    const name=boundedText(row.name,120,'Item '+(i+1)),unit=boundedText(row.unit,24,'Unit');
    for(const [field,places] of [['quantity',3],['priceA',4],['priceB',4]]){
      const raw=row[field];if(field!=='quantity'&&String(raw??'').trim()==='')continue;
      scaled(raw,places,field);
    }
    return {name,unit,quantity:String(row.quantity).trim(),priceA:String(row.priceA??'').trim(),priceB:String(row.priceB??'').trim()};
  });
  const vendor=(value,label)=>{
    if(!value||typeof value!=='object')throw new RangeError('Missing supplier '+label);
    const name=boundedText(value.name,80,label+' name');
    scaled(value.discount,2,'Discount',100n); scaled(value.shipping,2,'Shipping');
    return {name,discount:String(value.discount).trim(),shipping:String(value.shipping).trim()};
  };
  return {items,vendorA:vendor(data.vendorA,'A'),vendorB:vendor(data.vendorB,'B')};
}

export function compareSuppliers(data){
  const project=normalizeComparison(data);
  const lines=project.items.map(row=>{
    const quantity=scaled(row.quantity,3,'Quantity');
    // 3 quantity decimals × 4 price decimals = 7 decimal digits in EUR.
    const per=price=>price===''?null:toNumber(halfUp(quantity*scaled(price,4,'Unit price'),100000n));
    return {...row,amountACents:per(row.priceA),amountBCents:per(row.priceB)};
  });
  const total=(vendor,side)=>{
    const amounts=lines.map(line=>line['amount'+side+'Cents']);
    const missing=amounts.filter(v=>v===null).length;
    const subtotalCents=amounts.reduce((sum,v)=>sum+BigInt(v??0),0n);
    const discount=scaled(vendor.discount,2,'Discount',100n);
    const discountCents=halfUp(subtotalCents*discount,10000n);
    const shippingCents=scaled(vendor.shipping,2,'Shipping');
    return {name:vendor.name,missing,subtotalCents:toNumber(subtotalCents),discountCents:toNumber(discountCents),shippingCents:toNumber(shippingCents),totalCents:missing?null:toNumber(subtotalCents-discountCents+shippingCents)};
  };
  const a=total(project.vendorA,'A'),b=total(project.vendorB,'B');
  const differenceCents=a.totalCents===null||b.totalCents===null?null:Math.abs(a.totalCents-b.totalCents);
  const cheaper=differenceCents===null?null:a.totalCents===b.totalCents?'equal':a.totalCents<b.totalCents?'A':'B';
  return {lines,a,b,differenceCents,cheaper};
}

export function comparisonProject(input){
  const project=normalizeComparison(input);
  return {schema:'hanitools-supplier-comparison',version:1,...project};
}
export function readComparisonProject(raw){
  if(typeof raw!=='string'||new TextEncoder().encode(raw).length>100000)throw new RangeError('Invalid project size');
  const value=JSON.parse(raw);if(!value||value.schema!=='hanitools-supplier-comparison'||value.version!==1)throw new RangeError('Invalid project schema');
  return normalizeComparison(value);
}
// Neutralize spreadsheet formula prefixes in user-controlled strings.
export function csvCell(value){
  let text=String(value??'');if(/^[\s]*[=+\-@]/u.test(text)||/^[\t\r\n]/u.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
