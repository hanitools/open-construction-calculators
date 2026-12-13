import {calculatorDefaults,parseCalculatorProject,CALCULATOR_PROJECT_SCHEMA} from './calculator-project.mjs';
import {parseRoofProject,ROOF_PROJECT_SCHEMA} from './roof-planner-project.mjs';
import {ROOF_GEOMETRY_MODES} from './roof-geometry.mjs';
import {ROOF_BASE_MATERIALS,ROOF_MATERIAL_REFERENCES,SHARED_ROOF_MATERIAL} from './roof-material-references.mjs';
export const PROJECT_KEYS=Object.freeze({flachdach:'gefaelleplan-rechner',steildach:'steildach-rechner','fenster-tueren':'fenster-rechner',wdvs:'wdvs-rechner',trockenbau:'trockenbau-rechner',fliesen:'fliesen-rechner','fliesen-schnittplan':'fliesen-schnittplan'});
export const QUICK_ROOF_DEFAULTS=Object.freeze({laenge:6,breite:3,gefaelle:2,entwTyp:'punkt_planar',matId:'bauder_pir_fa_g20',grunddMm:80,anfangMm:30,longSlope:2,crossSlope:8,plateL:1200,plateB:1200,baseMatId:ROOF_BASE_MATERIALS[0].value,basePlateL:ROOF_BASE_MATERIALS[0].plateLDefault,basePlateB:ROOF_BASE_MATERIALS[0].plateBDefault});
const roofLayerFields=['baseMatId','basePlateL','basePlateB'];
const roofModes=['dachreiter',...ROOF_GEOMETRY_MODES];
export function normalizeWorkspaceProject(key,project){
 if(!Object.hasOwn(PROJECT_KEYS,key))throw Error('Unbekannter Bedarfsrechner.');
 if(key==='flachdach'&&project?.schema===ROOF_PROJECT_SCHEMA)return parseRoofProject(JSON.stringify(project));
 if(project?.schema!==CALCULATOR_PROJECT_SCHEMA||project.calculator!==PROJECT_KEYS[key])throw Error('Das Projekt gehört nicht zu diesem Rechner.');
 if(key!=='flachdach')return {schema:CALCULATOR_PROJECT_SCHEMA,calculator:PROJECT_KEYS[key],values:parseCalculatorProject(JSON.stringify(project),PROJECT_KEYS[key])};
 const source=project.values;
 const isSharedFormat=source&&!roofLayerFields.some(name=>Object.hasOwn(source,name));
 const roofValues=isSharedFormat?{...source,baseMatId:SHARED_ROOF_MATERIAL,basePlateL:source.plateL,basePlateB:source.plateB}:source;
 const values={};for(const[name,base]of Object.entries(QUICK_ROOF_DEFAULTS)){const v=roofValues?.[name];if(typeof v!==typeof base||typeof v==='number'&&(!Number.isFinite(v)||v<0||v>10000))throw Error(`Ungültige Dacheingabe: ${name}.`);values[name]=v;}
 if(!roofModes.includes(values.entwTyp)||!ROOF_MATERIAL_REFERENCES.some(m=>m.value===values.matId))throw Error('Unbekannte Dachart oder Materialreferenz.');
 if(values.baseMatId!==SHARED_ROOF_MATERIAL&&!ROOF_BASE_MATERIALS.some(m=>m.value===values.baseMatId))throw Error('Unbekannte Grunddämmung.');
 return {schema:CALCULATOR_PROJECT_SCHEMA,calculator:PROJECT_KEYS[key],values};
}
export function workspaceProject(key,values){return normalizeWorkspaceProject(key,{schema:CALCULATOR_PROJECT_SCHEMA,calculator:PROJECT_KEYS[key],values});}
