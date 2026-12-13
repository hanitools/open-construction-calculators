// Simplified one-dimensional, series-resistance model for homogeneous layers.
// No thermal bridge, air cavity, moisture, structural or compliance verification.
export const MAX_LAYERS=20;
function num(value,label,{min=0,max=10000,positive=false}={}){
 const raw=String(value??'').trim().replace(',','.');
 if(!/^\d+(?:\.\d+)?$/.test(raw))throw new RangeError(label+' must be a decimal');
 const n=Number(raw);
 if(!Number.isFinite(n)||n<min||n>max||(positive&&n<=0))throw new RangeError(label+' outside supported range');
 return n;
}
function text(value,label,max=80){
 if(typeof value!=='string'||!value.trim()||value.length>max)throw new RangeError(label+' is invalid');
 return value.trim();
}
export function normalizeAssembly(value){
 if(!value||typeof value!=='object'||!Array.isArray(value.layers)||!value.layers.length||value.layers.length>MAX_LAYERS)throw new RangeError('Invalid layer list');
 const layers=value.layers.map(l=>{
  if(!l||typeof l!=='object'||Array.isArray(l))throw new RangeError('Invalid layer');
  const name=text(l.name,'Layer name');
  num(l.thicknessMm,'Thickness',{positive:true,max:10000});num(l.lambda,'Conductivity',{positive:true,min:0.00001,max:1000});
  return {name,thicknessMm:String(l.thicknessMm).trim(),lambda:String(l.lambda).trim()};
 });
 num(value.rsi,'Internal surface resistance',{max:10});num(value.rse,'External surface resistance',{max:10});
 return {name:text(value.name,'Variant name'),rsi:String(value.rsi).trim(),rse:String(value.rse).trim(),layers};
}
export function calculateAssembly(value){
 const input=normalizeAssembly(value);
 const layers=input.layers.map(l=>{const thicknessMm=num(l.thicknessMm,'Thickness',{positive:true,max:10000}),lambda=num(l.lambda,'Conductivity',{positive:true,min:.00001,max:1000});return {...l,thicknessMm,lambda,resistance:thicknessMm/1000/lambda}});
 const layerResistance=layers.reduce((sum,l)=>sum+l.resistance,0);
 const thicknessMm=layers.reduce((sum,l)=>sum+l.thicknessMm,0);
 const totalResistance=num(input.rsi,'Rsi',{max:10})+layerResistance+num(input.rse,'Rse',{max:10});
 const uValue=1/totalResistance;
 if(!Number.isFinite(uValue)||uValue<=0)throw new RangeError('Invalid U-value');
 return {name:input.name,layers,thicknessMm,layerResistance,totalResistance,uValue};
}
export function compareAssemblies(project){
 if(!project||typeof project!=='object')throw new RangeError('Invalid project');
 const a=calculateAssembly(project.a),b=calculateAssembly(project.b);
 const relativeReductionPercent=(a.uValue-b.uValue)/a.uValue*100;
 return {a,b,relativeReductionPercent,difference:a.uValue-b.uValue};
}
export function assemblyProject(input){
 return {schema:'hanitools-thermal-layers',version:1,a:normalizeAssembly(input.a),b:normalizeAssembly(input.b)};
}
export function readAssemblyProject(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>100000)throw new RangeError('Invalid project size');
 const data=JSON.parse(raw);if(!data||data.schema!=='hanitools-thermal-layers'||data.version!==1)throw new RangeError('Invalid project format');
 return {a:normalizeAssembly(data.a),b:normalizeAssembly(data.b)};
}
