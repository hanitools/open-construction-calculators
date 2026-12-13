import {CALCULATOR_PROJECT_CONFIG as configs} from './calculator-project-config.mjs';
import {WINDOW_OPENINGS,WINDOW_SUBSTRATES,WINDOW_MATERIALS,WINDOW_GLAZING,WINDOW_QUALITY,WINDOW_MANUFACTURERS,validateWindowRows} from './fenster.mjs';
import {resolveTileArea,TILE_AREA_MODES} from './area-measurement.mjs';
export const CALCULATOR_PROJECT_SCHEMA='hani-calculator-project-v1';
export function calculatorDefaults(key){const config=Object.hasOwn(configs,key)?configs[key]:null;if(!config)throw Error('Unbekannter Rechner.');return structuredClone(Object.fromEntries(Object.entries(config).map(([key,spec])=>[key,spec.default])));}
function windowRows(rows){
 if(!Array.isArray(rows)||rows.length<1||rows.length>500)throw Error('Ein bis 500 Elemente sind erforderlich.');
 const enums={opening:WINDOW_OPENINGS,substrate:WINDOW_SUBSTRATES,material:WINDOW_MATERIALS,glazing:WINDOW_GLAZING,quality:WINDOW_QUALITY,manufacturer:WINDOW_MANUFACTURERS};const ids=new Set();
 const safe=rows.map((row,i)=>{if(!row||typeof row!=='object')throw Error(`Element ${i+1} ist ungültig.`);const out={};
  for(const key of ['id','room','model','remark']){if(typeof row[key]!=='string'||row[key].length>(key==='remark'?2000:240))throw Error(`Element ${i+1}: ${key} ist ungültig.`);out[key]=row[key];}
  if(!out.id||ids.has(out.id))throw Error('Die Elementkennungen müssen eindeutig sein.');ids.add(out.id);
  for(const key of ['width','height','quantity']){if(row[key]===''||row[key]===null||typeof row[key]==='boolean'||!Number.isFinite(Number(row[key])))throw Error(`Element ${i+1}: ${key} fehlt.`);out[key]=Number(row[key]);}
  for(const[key,values]of Object.entries(enums)){if(!values.some(([value])=>value===row[key]))throw Error(`Element ${i+1}: unbekanntes ${key}.`);out[key]=row[key];}
  for(const key of ['rc2','innerSill','outerSill']){if(typeof row[key]!=='boolean')throw Error(`Element ${i+1}: ${key} ist ungültig.`);out[key]=row[key];}
  if(row.separateSillSealing!==undefined&&typeof row.separateSillSealing!=='boolean')throw Error(`Element ${i+1}: Schwellenoption ist ungültig.`);
  out.separateSillSealing=row.separateSillSealing??false;
  return out;
 });const errors=validateWindowRows(safe);if(errors.length)throw Error(errors.join(' '));return safe;
}
export function parseCalculatorProject(text,expectedKey){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>200000)throw Error('Die Projektdatei darf höchstens 200 kB groß sein.');
 let data;try{data=JSON.parse(text);}catch{throw Error('Die Datei enthält kein gültiges JSON.');}
 if(data?.schema!==CALCULATOR_PROJECT_SCHEMA)throw Error('Unbekanntes Projektformat. Erwartet wird ein Hani-Tools-Rechnerprojekt Version 1.');
 if(data.calculator!==expectedKey||!configs[expectedKey])throw Error('Diese Projektdatei gehört zu einem anderen Rechner.');
 if(!data.values||typeof data.values!=='object'||Array.isArray(data.values))throw Error('Die Eingabedaten fehlen.');
 const values={};for(const[key,spec]of Object.entries(configs[expectedKey])){
  const value=data.values[key];
  if(value===undefined&&spec.optional){values[key]=structuredClone(spec.default);continue;}
  if(spec.type==='rows'){values[key]=windowRows(value);continue;}
  if(typeof value!==spec.type)throw Error(`Bitte ${key} vollständig und im richtigen Format eingeben.`);
  if(spec.type==='number'&&(!Number.isFinite(value)||value<0||value>1000000))throw Error(`Ungültige Zahl: ${key}.`);
  if(spec.type==='string'&&(value.length>2000||(spec.enum&&!spec.enum.includes(value))))throw Error(`Ungültige Auswahl: ${key}.`);
  values[key]=value;
 }
 if(expectedKey==='fliesen-rechner'){
  // Old project files selected primers under the grout field. Preserve the geometry and clear the product assignment.
  if(['codex_fg500s','codex_fg340'].includes(values.fugenKey))values.fugenKey='neutral';
  if(values.areaMode===TILE_AREA_MODES.GROSS_MINUS_DEDUCTION&&(!Object.hasOwn(data.values,'grossAreaM2')||!Object.hasOwn(data.values,'deductionAreaM2')))throw Error('Bruttofläche und manueller Abzug müssen im Aufmaßmodus vollständig angegeben sein.');
  const area=resolveTileArea(values);if(!area.valid)throw Error(area.error);
 }
 return values;
}
export function serializeCalculatorProject(key,values){const data={schema:CALCULATOR_PROJECT_SCHEMA,calculator:key,values};return JSON.stringify({...data,values:parseCalculatorProject(JSON.stringify(data),key)},null,2)+'\n';}
