// One-dimensional first-fit-decreasing cut planning. All length arithmetic
// is performed in tenths of a millimetre to avoid floating-point cut errors.
export const MAX_CUT_PIECES=200;
function ticks(v,label,{positive=false,max=50000}={}){
 const raw=String(v??'').trim().replace(',','.');
 if(!/^\d+(?:\.\d)?$/.test(raw))throw new RangeError(label+' requires at most one decimal place');
 const [a,b='0']=raw.split('.');const number=Number(a)*10+Number(b);
 if(!Number.isSafeInteger(number)||number<0||number>max*10||(positive&&number===0))throw new RangeError(label+' outside supported range');
 return number;
}
function label(v){if(typeof v!=='string'||!v.trim()||v.length>100)throw new RangeError('Invalid piece name');return v.trim()}
function count(v){const n=Number(v);if(!Number.isSafeInteger(n)||n<1||n>MAX_CUT_PIECES)throw new RangeError('Invalid piece count');return n}
export function normalizeCutPlan(input){
 if(!input||!Array.isArray(input.pieces)||!input.pieces.length||input.pieces.length>MAX_CUT_PIECES)throw new RangeError('Invalid cut list');
 const stock=ticks(input.stockMm,'Stock length',{positive:true}),kerf=ticks(input.kerfMm,'Saw kerf',{max:100}),trim=ticks(input.trimMm,'End trim',{max:1000});
 const usable=stock-2*trim;if(usable<=0)throw new RangeError('End trim exceeds stock length');
 let n=0;
 const pieces=input.pieces.map(p=>{
  if(!p||typeof p!=='object')throw new RangeError('Invalid piece');
  const length=ticks(p.lengthMm,'Piece length',{positive:true});
  if(length>usable)throw new RangeError('Piece is longer than usable stock');
  const q=count(p.quantity);n+=q;if(n>MAX_CUT_PIECES)throw new RangeError('Maximum 200 pieces');
  return {name:label(p.name),lengthMm:String(p.lengthMm).replace(',','.'),quantity:q};
 });
 return {stockMm:stock/10,kerfMm:kerf/10,trimMm:trim/10,pieces};
}
export function planTimberCuts(input){
 const d=normalizeCutPlan(input),stock=ticks(d.stockMm,'Stock'),kerf=ticks(d.kerfMm,'Kerf'),trim=ticks(d.trimMm,'Trim'),usable=stock-2*trim;
 const all=d.pieces.flatMap((p,i)=>Array.from({length:p.quantity},(_,j)=>({name:p.name,length:ticks(p.lengthMm,'Piece'),order:i,number:j+1})));
 all.sort((a,b)=>b.length-a.length||a.order-b.order||a.number-b.number);
 const boards=[];
 for(const p of all){
  // A cut must leave a physically usable remnant or consume exactly the rest.
  const required=b=>p.length===b.remaining?p.length:p.length+kerf;
  let board=boards.find(b=>required(b)<=b.remaining);
  if(!board){board={remaining:usable,pieces:[],kerfLoss:0};boards.push(board)}
  if(required(board)>board.remaining)throw new RangeError('Piece plus saw kerf exceeds usable stock');
  const used=required(board);const kerfAfter=used-p.length;
  board.pieces.push({name:p.name,length:p.length,kerfAfter});board.remaining-=used;board.kerfLoss+=kerfAfter;
 }
 const net=all.reduce((sum,p)=>sum+p.length,0),total=boards.length*stock;
 const kerfLoss=boards.reduce((s,b)=>s+b.kerfLoss,0),trimLoss=boards.length*2*trim,leftover=boards.reduce((s,b)=>s+b.remaining,0);
 if(net+kerfLoss+trimLoss+leftover!==total)throw Error('Cut accounting mismatch');
 return {stockMm:stock/10,usableMm:usable/10,stockCount:boards.length,cutCount:all.length,netMm:net/10,purchasedMm:total/10,kerfLossMm:kerfLoss/10,trimLossMm:trimLoss/10,leftoverMm:leftover/10,utilizationPercent:net/total*100,
  boards:boards.map((b,i)=>({number:i+1,remainingMm:b.remaining/10,kerfLossMm:b.kerfLoss/10,pieces:b.pieces.map(p=>({name:p.name,lengthMm:p.length/10,kerfAfterMm:p.kerfAfter/10}))}))};
}
export function cutProject(input){return {schema:'hanitools-timber-cut',version:1,...normalizeCutPlan(input)}}
export function readCutProject(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('Invalid project size');const x=JSON.parse(raw);if(!x||x.schema!=='hanitools-timber-cut'||x.version!==1)throw new RangeError('Invalid project format');return normalizeCutPlan(x)}
