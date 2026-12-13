import {readWorkflow,WORKFLOW_KEY} from './studio-carport-workflow-oss-457a3fabc18d.js';
// Local project binder. Known public calculator schemas only. No automatic draft writes.
import {readPlan,PLAN_STORAGE_KEY} from './hani-plan-model-oss-626df222a63c.js';
import {SKETCH_STORAGE_KEY} from './hani-plan-sketch-oss-864cf5d6c819.js';
import {readZoning,ZONING_STORAGE_KEY} from './hani-plan-zoning-oss-b27a3d3ac5e3.js';
import {readStair,STAIR_STORAGE_KEY} from './hani-plan-stair-oss-361082836649.js';
import {readCost,COST_STORAGE_KEY} from './hani-plan-cost-oss-cad095315f29.js';
import {readHoai} from './hani-plan-hoai-oss-22fa7d5f6f6b.js';
import {readFrame,FRAME_STORAGE_KEY} from './timber-frame-oss-c1cb04617360.js';
import {readStudioRoof,ROOF_STORAGE_KEY} from './studio-roof-oss-e7ed60a0654e.js';
import {readCarport,CARPORT_STORAGE_KEY} from './studio-carport-oss-6b8835aeab37.js';
import {readWall,WALL_STORAGE_KEY} from './studio-wall-oss-6fc3c9115c5b.js';
import {readCabinet,CABINET_STORAGE_KEY} from './studio-cabinet-oss-ec6445c53b6d.js';
import {readSheetProject,SHEET_STORAGE_KEY} from './studio-sheet-cut-oss-ec1e6a7015f0.js';
import {readJoinery,JOINERY_STORAGE_KEY} from './studio-joinery-oss-985350c0a159.js';
import {readCutProject,cutProject} from './timber-cut-oss-28fbaed4fe66.js';
import {readAssemblyProject,assemblyProject} from './thermal-layers-oss-6f76d13ec1ed.js';
import {readMaterialList,MATERIAL_LIST_KEY} from './material-list-oss-6966cfa50481.js';
export const BINDER_KEY='hanitools-studio-project-binder:v1';
const entry=(id,de,en,href,key,read)=>({id,de,en,href,key,read});
export const STUDIO_TOOLS=[
 entry('carport-workflow','Carport-Angebotsentwurf','Carport estimate workflow','hani-plan-carport-assistent.html',WORKFLOW_KEY,readWorkflow),
 entry('sketch','Grundriss','Floor plan','hani-plan-grundriss.html',SKETCH_STORAGE_KEY,readPlan),
 entry('areas','Wohnflächen','Living areas','hani-plan-flaechen.html',PLAN_STORAGE_KEY,readPlan),
 entry('zoning','GRZ/GFZ','Site ratios','hani-plan-grz.html',ZONING_STORAGE_KEY,readZoning),
 entry('stair','Treppe','Stair','hani-plan-treppe.html',STAIR_STORAGE_KEY,readStair),
 entry('cost','Baukosten','Construction budget','hani-plan-kosten.html',COST_STORAGE_KEY,readCost),
 entry('hoai','HOAI-Orientierung','HOAI orientation','hani-plan-hoai.html','hanitools-hani-plan:hoai-v1',readHoai),
 entry('frame','Holzrahmen','Timber framing','hani-plan-holzrahmen.html',FRAME_STORAGE_KEY,readFrame),
 entry('roof','Dachplaner','Roof planner','hani-plan-dachstudio.html',ROOF_STORAGE_KEY,readStudioRoof),
 entry('carport','Carport','Carport','hani-plan-carport.html',CARPORT_STORAGE_KEY,readCarport),
 entry('wall','Wandaufbau','Wall assembly','hani-plan-wandaufbau.html',WALL_STORAGE_KEY,readWall),
 entry('cabinet','Schrank','Cabinet','hani-plan-schrank.html',CABINET_STORAGE_KEY,readCabinet),
 entry('sheet','Plattenzuschnitt','Sheet cutting','hani-plan-plattenzuschnitt.html',SHEET_STORAGE_KEY,readSheetProject),
 entry('joinery','Holzverbindungen','Wood joints','hani-plan-holzverbindungen.html',JOINERY_STORAGE_KEY,readJoinery),
 entry('cut','Holzzuschnitt','Timber cuts','holz-zuschnitt.html','hanitools-timber-cut:local',raw=>cutProject(readCutProject(raw))),
 entry('thermal','U-Wert-Vergleich','U-value comparison','schichten-uwert.html','hanitools-thermal-layers:local',raw=>assemblyProject(readAssemblyProject(raw))),
 entry('material','Materialliste','Material list','materialliste.html',MATERIAL_LIST_KEY,readMaterialList)
];
const bytes=s=>new TextEncoder().encode(s).length;
const byId=id=>STUDIO_TOOLS.find(t=>t.id===id);
export function emptyBinder(name='Projekt / Project'){return {schema:'hanitools-studio-binder',version:1,name,entries:[]}}
export function normalizeBinder(v){
 if(!v||v.schema!=='hanitools-studio-binder'||v.version!==1||typeof v.name!=='string'||!v.name.trim()||v.name.length>100||!Array.isArray(v.entries)||v.entries.length>STUDIO_TOOLS.length)throw new RangeError('binder format');
 const keys=new Set(),entries=v.entries.map(e=>{const t=byId(e?.toolId);if(!t||keys.has(t.id)||typeof e.raw!=='string'||bytes(e.raw)>200000)throw new RangeError('binder entry');keys.add(t.id);
 // Rebuild with the owning tool's validator; unknown surplus fields are not retained.
 const raw=JSON.stringify(t.read(e.raw));return {toolId:t.id,raw}});
 const p={schema:v.schema,version:1,name:v.name.trim(),entries};if(bytes(JSON.stringify(p))>2000000)throw new RangeError('binder size');return p;
}
export function readBinder(raw){if(typeof raw!=='string'||bytes(raw)>2000000)throw new RangeError('binder size');return normalizeBinder(JSON.parse(raw))}
export function putBinderEntry(binder,id,raw){const v=normalizeBinder(binder);return normalizeBinder({...v,entries:[...v.entries.filter(e=>e.toolId!==id),{toolId:id,raw}]})}
export function removeBinderEntry(binder,id){const p=normalizeBinder(binder);return normalizeBinder({...p,entries:p.entries.filter(e=>e.toolId!==id)})}
export function captureDraft(binder,id,storage){const t=byId(id);if(!t)throw new RangeError('tool');const raw=storage.getItem(t.key);if(raw===null)throw new RangeError('draft not found');return putBinderEntry(binder,id,raw)}
