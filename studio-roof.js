// Schematic rectangular roof geometry and net material quantities, no structural design.
// Horizontal lengths and section sizes are integer mm, pitch in degrees.
export const ROOF_STORAGE_KEY='hanitools-studio-roof:v1';
export const ROOF_CUT_TRANSFER_KEY='hanitools-studio-roof:cut-transfer-v1';
const int=(v,min,max,key)=>{if((typeof v!=='string'&&typeof v!=='number')||!/^\d+$/.test(String(v).trim()))throw new RangeError(key);const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(key);return n};
function angle(v){const s=String(v).trim().replace(',','.');if(!/^\d+(?:\.\d{1,2})?$/.test(s))throw new RangeError('pitch');const n=Number(s);if(!Number.isFinite(n)||n<1||n>60)throw new RangeError('pitch');return n}
export function normalizeStudioRoof(value){
 if(!value||value.schema!=='hanitools-studio-roof'||value.version!==1||!['gable','mono'].includes(value.kind)||typeof value.name!=='string'||!value.name.trim()||value.name.length>100)throw new RangeError('project');
 const p={schema:value.schema,version:1,kind:value.kind,name:value.name.trim(),spanMm:int(value.spanMm,500,30000,'span'),lengthMm:int(value.lengthMm,500,50000,'length'),pitchDeg:angle(value.pitchDeg),eaveMm:int(value.eaveMm,0,2000,'horizontal eave overhang'),vergeMm:int(value.vergeMm,0,2000,'verge overhang'),rafterGridMm:int(value.rafterGridMm,100,2500,'nominal rafter grid'),rafterWidthMm:int(value.rafterWidthMm,20,300,'rafter section width'),rafterDepthMm:int(value.rafterDepthMm,20,500,'rafter section depth'),battenGridMm:int(value.battenGridMm,50,2000,'nominal row grid'),battenWidthMm:int(value.battenWidthMm,10,200,'batten width'),battenDepthMm:int(value.battenDepthMm,10,200,'batten depth')};
 if(p.rafterGridMm<p.rafterWidthMm||p.battenGridMm<p.battenWidthMm)throw new RangeError('grid smaller than member width');
 return p;
}
export function exampleStudioRoof(){return {schema:'hanitools-studio-roof',version:1,name:'Beispieldach / Example roof',kind:'gable',spanMm:8000,lengthMm:10000,pitchDeg:35,eaveMm:500,vergeMm:300,rafterGridMm:750,rafterWidthMm:80,rafterDepthMm:200,battenGridMm:330,battenWidthMm:50,battenDepthMm:30}}
const upMm=n=>Math.ceil(n-1e-9);
export function calculateStudioRoof(value){
 const p=normalizeStudioRoof(value),rad=p.pitchDeg*Math.PI/180,cos=Math.cos(rad),tan=Math.tan(rad),faces=p.kind==='gable'?2:1,wallRunMm=p.spanMm/faces,horizontalRunMm=wallRunMm+p.eaveMm*(p.kind==='gable'?1:2),slopeMm=horizontalRunMm/cos,roofLengthMm=p.lengthMm+2*p.vergeMm;
 const rafterIntervals=Math.ceil(p.lengthMm/p.rafterGridMm),rafterPitchMm=p.lengthMm/rafterIntervals,rafterPositions=rafterIntervals+1,battenIntervals=Math.ceil(slopeMm/p.battenGridMm),battenPitchMm=slopeMm/battenIntervals,battenRowsPerFace=battenIntervals+1;
 if(rafterPitchMm<p.rafterWidthMm||battenPitchMm<p.battenWidthMm)throw new RangeError('equalized grid smaller than member width');
 const rafterCount=rafterPositions*faces,battenCount=battenRowsPerFace*faces,rafterNetMm=rafterCount*slopeMm,battenNetMm=battenCount*roofLengthMm;
 return {project:p,faces,wallRunMm,horizontalRunMm,slopeMm,roofLengthMm,riseMm:wallRunMm*tan,roofAreaM2:faces*slopeMm*roofLengthMm/1e6,projectedAreaM2:(p.spanMm+2*p.eaveMm)*roofLengthMm/1e6,rafterPositions,rafterPitchMm,rafterCount,rafterNetMm,rafterVolumeM3:rafterNetMm*p.rafterWidthMm*p.rafterDepthMm/1e9,rafterProposalMm:upMm(slopeMm),battenRowsPerFace,battenPitchMm,battenCount,battenNetMm,battenVolumeM3:battenNetMm*p.battenWidthMm*p.battenDepthMm/1e9,battenProposalMm:roofLengthMm};
}
export function readStudioRoof(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>150000)throw new RangeError('size');return normalizeStudioRoof(JSON.parse(raw))}
export function roofCutProposal(value,which='rafters',lang='de'){
 const r=calculateStudioRoof(value);if(!['rafters','battens'].includes(which))throw new RangeError('group');
 const isRafter=which==='rafters',count=isRafter?r.rafterCount:r.battenCount,length=isRafter?r.rafterProposalMm:r.battenProposalMm;
 if(count>200||length>49980)throw new RangeError('cut limits');
 const stockMm=Math.max(3000,Math.min(50000,Math.ceil((length+20)/500)*500));
 return {schema:'hanitools-timber-cut',version:1,stockMm,kerfMm:3,trimMm:5,pieces:[{name:lang==='en'?(isRafter?'Rafter geometry proposal':'Batten row geometry proposal'):(isRafter?'Sparren-Geometrievorschlag':'Lattenreihen-Geometrievorschlag'),lengthMm:String(length),quantity:count}]};
}
const esc=v=>String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function roofDrawing(value,lang='de',mode='spatial'){
 const r=calculateStudioRoof(value),p=r.project,tan=Math.tan(p.pitchDeg*Math.PI/180),lo=-p.eaveMm,hi=p.spanMm+p.eaveMm,mid=p.spanMm/2,ya=-p.vergeMm,yb=p.lengthMm+p.vergeMm;
 const z=x=>p.kind==='gable'?Math.min(x,p.spanMm-x)*tan:x*tan;
 const xs=p.kind==='gable'?[lo,mid,hi]:[lo,hi];
 const project=mode==='section'?(x,y)=>[x,-z(x)]:mode==='plan'?(x,y)=>[x,y]:(x,y)=>[(x-y*.77), (x*.55+y*.55-z(x)*.65)];
 const vertices=xs.flatMap(x=>[project(x,ya),project(x,yb)]),minX=Math.min(...vertices.map(v=>v[0])),maxX=Math.max(...vertices.map(v=>v[0])),minY=Math.min(...vertices.map(v=>v[1])),maxY=Math.max(...vertices.map(v=>v[1]));
 const scale=Math.min(780/Math.max(maxX-minX,1),350/Math.max(maxY-minY,1)),ox=(900-(maxX-minX)*scale)/2-minX*scale,oy=65-minY*scale;
 const q=(x,y)=>{const [a,b]=project(x,y);return [Math.round((a*scale+ox)*100)/100,Math.round((b*scale+oy)*100)/100]};
 const poly=v=>v.map(p=>p.join(',')).join(' ');
 const line=(a,b,color,width=1.4,dash='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="'+width+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
 const txt=(x,y,t,size=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+size+'" fill="#18323e">'+esc(t)+'</text>';
 let svg='<rect width="900" height="510" fill="#f6f9fa"/>';
 if(mode==='section'){
  const a=q(0,0),b=q(p.spanMm,0); // support line is horizontal in section
  const baseY=Math.max(a[1],b[1]);svg+=line([a[0],baseY],[b[0],baseY],'#69838b',1.5,'5 4');
  for(let i=0;i<xs.length-1;i++)svg+=line(q(xs[i],0),q(xs[i+1],0),'#ad7240',5);
  for(const x of [0,p.spanMm]){const p0=q(x,0);svg+=line(p0,[p0[0],baseY+18],'#355969',2)}
  svg+=txt(450,baseY+22,p.spanMm+' mm');
  svg+=txt(450,455,(lang==='en'?'Axis length / rise: ':'Achslänge / Steigung: ')+(r.slopeMm/1000).toFixed(3)+' m / '+(r.riseMm/1000).toFixed(3)+' m',13);
 }else{
  for(let i=0;i<xs.length-1;i++){const a=xs[i],b=xs[i+1];svg+='<polygon points="'+poly([q(a,ya),q(b,ya),q(b,yb),q(a,yb)])+'" fill="'+(i?'#e5eef0':'#d8e7e9')+'" stroke="#627e87" stroke-width="1.6"/>'}
  // Scale the rendered line count for huge models; quantitative results stay exact.
  const rStep=Math.max(1,Math.ceil(r.rafterPositions/70)),bStep=Math.max(1,Math.ceil(r.battenRowsPerFace/65));
  {for(let f=0;f<xs.length-1;f++){for(let j=0;j<r.battenRowsPerFace;j+=bStep){const x=xs[f]+(xs[f+1]-xs[f])*j/(r.battenRowsPerFace-1);svg+=line(q(x,ya),q(x,yb),'#aa9f8b',.75)}svg+=line(q(xs[f+1],ya),q(xs[f+1],yb),'#aa9f8b',.75)}}
  {for(let j=0;j<r.rafterPositions;j+=rStep){const y=p.lengthMm*j/(r.rafterPositions-1);for(let f=0;f<xs.length-1;f++)svg+=line(q(xs[f],y),q(xs[f+1],y),'#a96e3d',1.7)}for(let f=0;f<xs.length-1;f++)svg+=line(q(xs[f],p.lengthMm),q(xs[f+1],p.lengthMm),'#a96e3d',1.7)}
  if(p.kind==='gable')svg+=line(q(mid,ya),q(mid,yb),'#355969',2.4);
  if(rStep>1||bStep>1)svg+=txt(450,451,lang==='en'?'Member lines simplified for display':'Bauteillinien für Darstellung vereinfacht',13);
 }
 svg+=txt(450,32,p.spanMm+' × '+p.lengthMm+' mm · '+p.pitchDeg+'°',16)+txt(450,485,lang==='en'?'Schematic centreline geometry — not a structural drawing':'Schematische Achsgeometrie – kein statischer Nachweis',14);
 const label=lang==='en'?(mode==='section'?'Roof section':mode==='plan'?'Roof plan':'Spatial roof sketch'):(mode==='section'?'Dachquerschnitt':mode==='plan'?'Dachaufsicht':'Räumliche Dachskizze');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 510" role="img" aria-label="'+label+'"><title>'+esc(p.name)+'</title>'+svg+'</svg>';
}
