// Independent deterministic rectangular guillotine packing, integral 0.1 mm ticks.
// Material/thickness groups are isolated; each split reserves a physical kerf.
// A heuristic, not a globally optimal or machine-ready cutting program.
export const SHEET_STORAGE_KEY='hanitools-studio-sheet-cut:v1';
export const SHEET_TRANSFER_KEY='hanitools-studio-sheet-cut:parts-transfer-v1';
export const MAX_SHEET_PARTS=300;
const text=(v,k,max=100)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw new RangeError(k);return v.trim()};
const ticks=(v,min,max,k)=>{if((typeof v!=='string'&&typeof v!=='number')||!/^\d+(?:[.,]\d)?$/.test(String(v).trim()))throw new RangeError(k);const [a,b='0']=String(v).trim().replace(',','.').split('.'),n=Number(a)*10+Number(b);if(!Number.isSafeInteger(n)||n<min*10||n>max*10)throw new RangeError(k);return n};
const qty=v=>{if(!/^\d+$/.test(String(v).trim()))throw new RangeError('quantity');const n=Number(v);if(!Number.isSafeInteger(n)||n<1||n>MAX_SHEET_PARTS)throw new RangeError('quantity');return n};
const key=(m,t)=>JSON.stringify([m,t]),mm=v=>v/10,m2=v=>v/1e8;
function normalizeParts(parts){
 if(!Array.isArray(parts)||parts.length<1||parts.length>MAX_SHEET_PARTS)throw new RangeError('part list');
 let total=0;const rows=parts.map(p=>{if(!p||!['length','none'].includes(p.grain))throw new RangeError('grain');
 const q=qty(p.quantity);total+=q;if(total>MAX_SHEET_PARTS)throw new RangeError('maximum 300 pieces');
 return {name:text(p.name,'part name'),material:text(p.material,'material',80),thicknessMm:mm(ticks(p.thicknessMm,.1,1000,'thickness')),lengthMm:mm(ticks(p.lengthMm,.1,10000,'part length')),widthMm:mm(ticks(p.widthMm,.1,10000,'part width')),quantity:q,grain:p.grain,edgeMm:mm(ticks(p.edgeMm??0,0,40000,'edge length'))}});
 return rows;
}
export function defaultSheetStocks(parts){const rows=normalizeParts(parts),groups=new Map();for(const r of rows){const k=key(r.material,r.thicknessMm);if(!groups.has(k))groups.set(k,{material:r.material,thicknessMm:r.thicknessMm,lengthMm:2800,widthMm:2070,kerfMm:3,trimMm:10})}return [...groups.values()]}
export function normalizeSheetProject(v){
 if(!v||v.schema!=='hanitools-studio-sheet-cut'||v.version!==1||!Array.isArray(v.stocks)||v.stocks.length<1||v.stocks.length>50)throw new RangeError('project format');
 const parts=normalizeParts(v.parts),stocks=v.stocks.map(s=>{if(!s)throw new RangeError('stock');const p={material:text(s.material,'stock material',80),thicknessMm:mm(ticks(s.thicknessMm,.1,1000,'stock thickness')),lengthMm:mm(ticks(s.lengthMm,10,10000,'stock length')),widthMm:mm(ticks(s.widthMm,10,10000,'stock width')),kerfMm:mm(ticks(s.kerfMm,0,100,'kerf')),trimMm:mm(ticks(s.trimMm,0,1000,'trim'))};if(p.lengthMm<=2*p.trimMm||p.widthMm<=2*p.trimMm)throw new RangeError('trim exceeds stock');return p});
 const keys=new Set(stocks.map(s=>key(s.material,s.thicknessMm)));if(keys.size!==stocks.length||parts.some(r=>!keys.has(key(r.material,r.thicknessMm))))throw new RangeError('stock group missing/duplicate');
 return {schema:v.schema,version:1,name:text(v.name,'project name',100),parts,stocks};
}
export function sheetProjectFromParts(v){
 if(!v||v.schema!=='hanitools-sheet-parts'||v.version!==1)throw new RangeError('parts format');
 const parts=normalizeParts(v.parts);return normalizeSheetProject({schema:'hanitools-studio-sheet-cut',version:1,name:v.name,parts,stocks:defaultSheetStocks(parts)});
}
export function exampleSheetProject(){const parts=[{name:'Seitenwand',material:'Korpusplatte',thicknessMm:18,lengthMm:2000,widthMm:500,quantity:2,grain:'length'},{name:'Fachboden',material:'Korpusplatte',thicknessMm:18,lengthMm:473,widthMm:480,quantity:6,grain:'none'}];return sheetProjectFromParts({schema:'hanitools-sheet-parts',version:1,name:'Beispiel / Example',parts})}
export function readSheetProject(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>200000)throw new RangeError('file size');const v=JSON.parse(raw);return v?.schema==='hanitools-sheet-parts'?sheetProjectFromParts(v):normalizeSheetProject(v)}
// Partition free rectangle with two guillotine cuts, leaving disjoint reusable rectangles.
function split(r,w,h,k,verticalFirst){
 const dx=r.w-w,dy=r.h-h;if(dx<0||dy<0||dx>0&&dx<k||dy>0&&dy<k)return null;
 const free=[],cuts=[];let kerfArea=0;
 const keep=(x,y,w,h)=>{if(w>0&&h>0)free.push({x,y,w,h})};
 const cut=(axis,x,y,length)=>{cuts.push({axis,x,y,length,kerf:k});kerfArea+=length*k};
 if(verticalFirst){
  if(dx>0){cut('x',r.x+w,r.y,r.h);keep(r.x+w+k,r.y,dx-k,r.h)}
  if(dy>0){cut('y',r.x,r.y+h,w);keep(r.x,r.y+h+k,w,dy-k)}
 }else{
  if(dy>0){cut('y',r.x,r.y+h,r.w);keep(r.x,r.y+h+k,r.w,dy-k)}
  if(dx>0){cut('x',r.x+w,r.y,h);keep(r.x+w+k,r.y,dx-k,h)}
 }
 return {free,cuts,kerfArea};
}
function runGroup(parts,stock,sortMode,splitMode){
 const L=ticks(stock.lengthMm,10,10000,'length'),W=ticks(stock.widthMm,10,10000,'width'),trim=ticks(stock.trimMm,0,1000,'trim'),k=ticks(stock.kerfMm,0,100,'kerf'),usable={x:trim,y:trim,w:L-2*trim,h:W-2*trim},boards=[];
 const score=(a,b)=>sortMode===0?b.w*b.h-a.w*a.h:sortMode===1?Math.max(b.w,b.h)-Math.max(a.w,a.h):sortMode===2?b.w-a.w:b.h-a.h;
 const all=parts.flatMap((p,i)=>Array.from({length:p.quantity},(_,j)=>({name:p.name,w:ticks(p.lengthMm,.1,10000,'length'),h:ticks(p.widthMm,.1,10000,'width'),grain:p.grain,part:i,index:j+1}))).sort((a,b)=>score(a,b)||b.w*b.h-a.w*a.h||a.part-b.part||a.index-b.index);
 function orientations(p){return p.grain==='none'&&p.w!==p.h?[[p.w,p.h,false],[p.h,p.w,true]]:[[p.w,p.h,false]]}
 function choose(board,p){
  let best=null;
  board.free.forEach((r,i)=>{for(const [w,h,rotated] of orientations(p))for(const v of [true,false]){const s=split(r,w,h,k,v);if(!s)continue;const largest=Math.max(0,...s.free.map(q=>q.w*q.h)),short=Math.min(r.w-w,r.h-h),area=r.w*r.h-w*h;const metric=splitMode===0?[area,short,-largest,s.kerfArea]:[area,-largest,short,s.kerfArea];const candidate={...s,w,h,rotated,i,r,metric};if(!best||metric.some((x,j)=>x<best.metric[j]&&metric.slice(0,j).every((y,k)=>y===best.metric[k])))best=candidate;}});
  return best;
 }
 for(const p of all){let board=null,candidate=null;for(const b of boards){const c=choose(b,p);if(c&&(!candidate||c.metric.some((x,j)=>x<candidate.metric[j]&&c.metric.slice(0,j).every((y,k)=>y===candidate.metric[k])))){board=b;candidate=c}}
  if(!board){board={free:[{...usable}],parts:[],cuts:[],kerfArea:0};candidate=choose(board,p);if(!candidate)throw new RangeError('Part cannot fit stock with trim and kerf: '+p.name);boards.push(board)}
  board.free.splice(candidate.i,1,...candidate.free);board.parts.push({name:p.name,x:candidate.r.x,y:candidate.r.y,w:candidate.w,h:candidate.h,rotated:candidate.rotated,part:p.part,index:p.index,grain:p.grain});board.cuts.push(...candidate.cuts);board.kerfArea+=candidate.kerfArea;
 }
 const net=boards.reduce((s,b)=>s+b.parts.reduce((a,p)=>a+p.w*p.h,0),0),offcut=boards.reduce((s,b)=>s+b.free.reduce((a,r)=>a+r.w*r.h,0),0),kerfArea=boards.reduce((s,b)=>s+b.kerfArea,0),trimArea=boards.length*(L*W-usable.w*usable.h),gross=boards.length*L*W;
 if(net+offcut+kerfArea+trimArea!==gross)throw Error('area reconciliation');
 return {boards,L,W,trim,k,net,offcut,kerfArea,trimArea,gross,cutCount:boards.reduce((s,b)=>s+b.cuts.length,0)};
}
export function calculateSheetCuts(v){
 const p=normalizeSheetProject(v),groups=[];
 for(const stock of p.stocks){const parts=p.parts.filter(r=>key(r.material,r.thicknessMm)===key(stock.material,stock.thicknessMm));if(!parts.length)continue;let best=null;
 for(let sort=0;sort<4;sort++)for(let splitMode=0;splitMode<2;splitMode++){const r=runGroup(parts,stock,sort,splitMode);if(!best||r.boards.length<best.boards.length||r.boards.length===best.boards.length&&r.cutCount<best.cutCount)best=r}
 const rect=r=>({xMm:mm(r.x),yMm:mm(r.y),lengthMm:mm(r.w),widthMm:mm(r.h)});
 const boards=best.boards.map((b,i)=>({number:i+1,parts:b.parts.map(q=>({...rect(q),name:q.name,grain:q.grain,rotated:q.rotated,index:q.index,part:q.part})),offcuts:b.free.map(rect),cuts:b.cuts.map(c=>({axis:c.axis,xMm:mm(c.x),yMm:mm(c.y),lengthMm:mm(c.length),kerfMm:mm(c.kerf)})),kerfAreaM2:m2(b.kerfArea)}));
 groups.push({stock,boards,stockCount:boards.length,partCount:parts.reduce((s,x)=>s+x.quantity,0),netM2:m2(best.net),grossM2:m2(best.gross),offcutM2:m2(best.offcut),kerfM2:m2(best.kerfArea),trimM2:m2(best.trimArea),cutCount:best.cutCount,utilization:best.net/best.gross*100});
 }
 const sum=k=>groups.reduce((s,g)=>s+g[k],0),grossM2=sum('grossM2'),netM2=sum('netM2');
 return {project:p,groups,stockCount:sum('stockCount'),partCount:sum('partCount'),netM2,grossM2,offcutM2:sum('offcutM2'),kerfM2:sum('kerfM2'),trimM2:sum('trimM2'),cutCount:sum('cutCount'),utilization:netM2/grossM2*100};
}
const esc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const colors=['#bddad5','#e5d3b7','#c4d8eb','#e3c4ce','#d3dfb6','#d7d0e9'];
export function sheetDrawing(group,board,lang='de'){
 const s=group.stock,scale=Math.min(800/s.lengthMm,410/s.widthMm),ox=(900-s.lengthMm*scale)/2,oy=65;
 const rect=(x,y,w,h,fill,stroke='#536d76')=>'<rect x="'+(ox+x*scale)+'" y="'+(oy+y*scale)+'" width="'+w*scale+'" height="'+h*scale+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".7"/>';
 const txt=(x,y,t,size=13)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+size+'" fill="#18323e">'+esc(t)+'</text>';
 let svg='<rect width="900" height="510" fill="#f6f9fa"/>'+rect(0,0,s.lengthMm,s.widthMm,'#d9dde0')+rect(s.trimMm,s.trimMm,s.lengthMm-2*s.trimMm,s.widthMm-2*s.trimMm,'#faf8f1');
 for(const p of board.offcuts)svg+=rect(p.xMm,p.yMm,p.lengthMm,p.widthMm,'#faf8f1','#9aa8aa');
 for(const p of board.parts){svg+='<g><title>'+esc(p.name+' '+p.lengthMm+' × '+p.widthMm+' mm')+'</title>'+rect(p.xMm,p.yMm,p.lengthMm,p.widthMm,colors[p.part%colors.length]);const w=p.lengthMm*scale,h=p.widthMm*scale;if(w>90&&h>35){svg+=txt(ox+(p.xMm+p.lengthMm/2)*scale,oy+(p.yMm+p.widthMm/2)*scale-4,p.name.length>18?p.name.slice(0,16)+'…':p.name,12)+txt(ox+(p.xMm+p.lengthMm/2)*scale,oy+(p.yMm+p.widthMm/2)*scale+12,p.lengthMm+' × '+p.widthMm,11)}svg+='</g>'}
 for(const c of board.cuts)if(c.kerfMm>0)svg+=rect(c.xMm,c.yMm,c.axis==='x'?c.kerfMm:c.lengthMm,c.axis==='x'?c.lengthMm:c.kerfMm,'#b65a50','#b65a50');
 svg+=txt(450,25,s.material+' · '+s.thicknessMm+' mm · '+s.lengthMm+' × '+s.widthMm+' mm',15)+txt(450,497,lang==='en'?'Sheet length / grain direction →':'Plattenlänge / Faserrichtung →');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510" role="img" aria-label="'+(lang==='en'?'Cut layout':'Zuschnittplan')+'"><title>'+esc(s.material+' '+board.number)+'</title>'+svg+'</svg>';
}
