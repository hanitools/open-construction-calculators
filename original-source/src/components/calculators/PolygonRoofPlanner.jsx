import { publicHref } from '@/lib/site-navigation.mjs';
import{useEffect,useId,useMemo,useReducer,useRef,useState}from'react';
import CalculatorActions from './CalculatorActions';
import PolygonRoofViews from './PolygonRoofViews';
import{computePolygonRoof,polygonRoofHeightMmAt,samplePolygonRoofCut,polygonRoofDxf}from'@/lib/calculators/polygon-roof.mjs';
import{defaultRoofProject,parseRoofProject,serializeRoofProject,roofProjectPolygon}from'@/lib/calculators/roof-planner-project.mjs';
const fmt=(n,d=2)=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:d});
function historyReducer(s,a){if(a.type==='undo')return s.past.length?{past:s.past.slice(0,-1),present:s.past.at(-1),future:[s.present,...s.future],group:null}:s;if(a.type==='redo')return s.future.length?{past:[...s.past,s.present].slice(-50),present:s.future[0],future:s.future.slice(1),group:null}:s;if(a.type==='end')return{...s,group:null};if(a.type==='set'){const next=typeof a.next==='function'?a.next(s.present):a.next;return{past:a.group&&a.group===s.group?s.past:[...s.past,s.present].slice(-50),present:next,future:[],group:a.group||null};}return s;}
function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export default function PolygonRoofPlanner({onBack,initialProject,initialDraft,onProjectChange,headingProps,backButtonRef}){
 const[history,dispatch]=useReducer(historyReducer,null,()=>initialDraft?.history ?? {
  past:[],present:initialProject?parseRoofProject(JSON.stringify(initialProject)):defaultRoofProject(),future:[],group:null
 });const p=history.present;
 const[selected,setSelected]=useState(initialDraft?.selectedId ?? 'D1'),[placing,setPlacing]=useState(false),[fileError,setFileError]=useState('');const fileInput=useRef(null);
 const inputsRef = useRef(null);
 const selectedId=p.drains.some(d=>d.id===selected)?selected:p.drains[0]?.id;
 const set=(next,group)=>dispatch({type:'set',next,group});const patch=(key,value)=>set(current=>({...current,[key]:value}),key);
 const polygon=useMemo(()=>roofProjectPolygon(p),[p]);
 const model=useMemo(()=>computePolygonRoof({polygon,drains:p.drains,slope:p.slope,baseThicknessMm:p.baseThicknessMm,startThicknessMm:p.startThicknessMm,maxThicknessMm:p.maxThicknessMm}),[polygon,p.drains,p.slope,p.baseThicknessMm,p.startThicknessMm,p.maxThicknessMm]);
 const cuts=useMemo(()=>model.valid?p.cuts.map(c=>{const from={x:c.from.x-model.origin.x,y:c.from.y-model.origin.y},to={x:c.to.x-model.origin.x,y:c.to.y-model.origin.y};return {...c,from,to,result:samplePolygonRoofCut(model,{from,to,samples:60})};}):[],[model,p.cuts]);
 const formatError=useMemo(()=>{try{serializeRoofProject(p);return null;}catch(e){return e.message;}},[p]);
 const cutErrors=cuts.flatMap(c=>(c.result.errors||[]).map(message=>`Schnitt ${c.id}: ${message}`));
 const valid=model.valid&&cutErrors.length===0&&!formatError;
 useEffect(()=>{if(onProjectChange)onProjectChange(valid?parseRoofProject(JSON.stringify(p)):null);},[onProjectChange,p,valid]);
 function example(id) {
  const project = defaultRoofProject(id === 'l' ? 'l' : 'rectangle');
  if (id === 'center') {
   const x = project.width / 2;
   const y = project.height / 2;
   project.title = 'Rechteck mit mittigem Ablauf – Beispiel';
   project.drains = [{ id: 'D1', x, y, offsetMm: 0 }];
   project.cuts[1] = { id: 'B', from: { x, y: 0 }, to: { x, y: project.height } };
  }
  set(project);
  setSelected('D1');
  setPlacing(false);
  setFileError('');
 }
 function changeDrain(id,key,value){set(current=>({...current,drains:current.drains.map(d=>d.id===id?{...d,[key]:value}:d)}),`${id}.${key}`);}
 function moveDrain(id,point){if(!model.valid||polygonRoofHeightMmAt(model,point.x,point.y)===null)return false;const raw={x:Math.round((point.x+model.origin.x)*100)/100,y:Math.round((point.y+model.origin.y)*100)/100};set(current=>({...current,drains:current.drains.map(d=>d.id===id?{...d,...raw}:d)}));setPlacing(false);return true;}
 function addDrain(){
  if(p.drains.length>=4||!model.valid)return;
  const id=Array.from({length:20},(_,i)=>`D${i+1}`).find(id=>!p.drains.some(d=>d.id===id));
  // Use a point in an existing facet, away from the other drains; never the L cut-out.
  const candidates=model.surfaceTriangles.map(t=>({x:t.reduce((n,v)=>n+v.x,0)/3,y:t.reduce((n,v)=>n+v.y,0)/3}));
  const separation=q=>Math.min(...model.drains.map(d=>Math.hypot(q.x-d.x,q.y-d.y)));
  const point=candidates.sort((a,b)=>separation(b)-separation(a))[0];
  set(current=>({...current,drains:[...current.drains,{id,x:Number((point.x+model.origin.x).toFixed(6)),y:Number((point.y+model.origin.y).toFixed(6)),offsetMm:Math.min(...current.drains.map(d=>d.offsetMm))}]}));setSelected(id);setPlacing(true);
 }

 function removeDrain(id){if(p.drains.length<=1)return;setPlacing(false);set(current=>({...current,drains:current.drains.filter(d=>d.id!==id)}));if(selected===id)setSelected(p.drains.find(d=>d.id!==id).id);}
 function changeCut(id,side,key,value){set(current=>({...current,cuts:current.cuts.map(c=>c.id===id?{...c,[side]:{...c[side],[key]:value}}:c)}),`${id}.${side}.${key}`);}
 function addCut(){if(p.cuts.length>=3)return;const id=String.fromCharCode(65+p.cuts.length);set(current=>({...current,cuts:[...current.cuts,{id,from:{x:0,y:0},to:{x:current.width,y:current.height}}]}));}
 async function importProject(file){if(!file)return;try{if(file.size>200000)throw Error('Die Projektdatei darf höchstens 200 kB groß sein.');const project=parseRoofProject(await file.text());set(project);setSelected(project.drains[0].id);setPlacing(false);setFileError('');}catch(e){setFileError(e.message);}finally{if(fileInput.current)fileInput.current.value='';}}
 function focusFirstInvalidField() {
  const inputs = inputsRef.current;
  const target = inputs.querySelector('input[aria-invalid="true"]') || inputs;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'center' });
 }
 function print(){setPlacing(false);window.print();}
 const numeric=(label,key,min,max,step=.1)=><NumberField label={label} value={p[key]} onChange={v=>patch(key,v)} onBlur={()=>dispatch({type:'end'})} min={min} max={max} step={step}/>;
 return <main className="calculator-page polygon-roof-planner" style={{maxWidth:1200,margin:'0 auto',padding:'24px 16px',fontFamily:'system-ui,sans-serif'}}>
  <header><a className="calculator-no-print" href={publicHref("/")}>← Alle Bedarfsrechner</a><h1 {...headingProps}>Dachform und Abläufe planen</h1><p>Rechteck und L-Dach mit genauen Ablaufpositionen, Höhen, eigenen Schnitten und 3D. Die geometrische Vorplanung bleibt von Hersteller-Verlegeplan und Entwässerungsnachweis getrennt.</p></header>
  <div className="polygon-toolbar calculator-no-print"><a className="polygon-jump" href="#polygon-plan-views">Plan anzeigen ↓</a><button ref={backButtonRef} type="button" onClick={event => onBack(event, { history: { ...history, group: null }, selectedId })}>Zum Schnellrechner</button><button type="button" disabled={!history.past.length} onClick={()=>{dispatch({type:'undo'});setPlacing(false)}}>Rückgängig</button><button type="button" disabled={!history.future.length} onClick={()=>{dispatch({type:'redo'});setPlacing(false)}}>Wiederholen</button><button type="button" onClick={()=>{try{download(serializeRoofProject(p),'application/json','hani-tools-dachprojekt.json');setFileError('');}catch(e){setFileError(e.message);}}}>Projekt als JSON sichern</button><button type="button" onClick={()=>fileInput.current.click()}>Projektdatei laden</button><input ref={fileInput} className="polygon-file-input" type="file" accept=".json,application/json" aria-label="Dachprojektdatei laden" onChange={e=>importProject(e.target.files?.[0])}/></div>
  <CalculatorActions publicResultShortcut={Boolean(headingProps)} inputVersion={p} resultSelector="#polygon-plan-results" valid={valid} onPrint={print} onExample={example} examples={[{id:'center',label:'Rechteck · ein mittiger Ablauf'},{id:'rectangle',label:'Rechteck · zwei Abläufe'},{id:'l',label:'L-Dach · drei Abläufe'}]}/>
  <details className="calculator-no-print polygon-help"><summary>ⓘ So planst du dein Dach</summary><p>1. Dachmaße eingeben. Beim L-Dach wird die Aussparung oben rechts von den Außenmaßen abgezogen. 2. Abläufe mit x/y-Koordinaten und Anschlusshöhen festlegen. 3. Schnitte und Höhen prüfen, danach speichern oder drucken.</p><p>Alle Maße sind Meter, Dicken und Höhen Millimeter. Die Ablaufhöhe ist ein Versatz über dem gemeinsamen Niveau aus Grunddämmung plus Anfangsdicke. Beispiel: Grund 80 mm + Anfang 30 mm + Ablaufhöhe 20 mm ergibt ein Anschlussniveau von 130 mm. Zwei Prozent bedeuten 20 mm Höhenzuwachs je Meter auf einer ebenen Gefällefläche; Kehlen können flacher sein.</p><p>Die Geometrie berechnet Wege innerhalb des Dachumrisses. Wege entlang einer Dachkante erfordern eine gesonderte Anschlussprüfung. Notentwässerung, Ablaufleistung, Wind-/Last-/Wärmeschutznachweise und konkrete Werksplatten sind hier nicht bemessen.</p></details>
  {fileError&&<p role="alert" className="polygon-error">{fileError}</p>}
  {!valid&&<section role="alert" className="polygon-error"><h2>Eingaben prüfen</h2><ul>{(formatError ? [formatError] : [...(model.errors || []), ...cutErrors]).map((error,i)=><li key={i}>{error}</li>)}</ul><p>Es wird kein vorheriges Ergebnis als gültig übernommen. Korrigiere die Zahlen oder nutze „Rückgängig“. Beim Wechsel zum Schnellrechner bleibt dein Entwurf auf dieser Seite erhalten.</p>{formatError && <button className="calculator-no-print" type="button" onClick={focusFirstInvalidField}>Zum fehlerhaften Feld</button>}</section>}
  <div className="polygon-planner-grid">
   <section ref={inputsRef} id="polygon-plan-inputs" tabIndex={-1} style={{scrollMarginTop:110}} className="polygon-inputs calculator-no-print" onBlur={()=>dispatch({type:'end'})}>
    <h2>Dach</h2><label>Projektname<input value={p.title} maxLength={80} onChange={e=>patch('title',e.target.value)}/></label>
    <label>Dachform<select value={p.shape} onChange={e=>{const shape=e.target.value;set(current=>({...current,shape}));}}><option value="rectangle">Rechteck</option><option value="l">L-Dach, Aussparung oben rechts</option>{p.shape==='polygon'&&<option value="polygon">Kontur aus Projektdatei</option>}</select></label>
    {p.shape!=='polygon'&&<><div className="polygon-pair">{numeric('Außenmaß x (m)','width',.5,100)}{numeric('Außenmaß y (m)','height',.5,100)}</div>{p.shape==='l'&&<div className="polygon-pair">{numeric('Aussparung Breite (m)','notchWidth',.1,100)}{numeric('Aussparung Tiefe (m)','notchHeight',.1,100)}</div>}</>}
    {numeric('Gefälle der Flächen (%)','slope',.5,10)}<div className="polygon-pair">{numeric('Grunddämmung (mm)','baseThicknessMm',0,500,1)}{numeric('Anfangsdicke (mm)','startThicknessMm',0,500,1)}</div>{numeric('Maximale Gesamtdicke (mm)','maxThicknessMm',1,2000,1)}
    <label>Dämmstoff<select value={p.material} onChange={e=>patch('material',e.target.value)}>{['EPS','XPS','PIR','Mineralwolle'].map(m=><option key={m}>{m}</option>)}</select></label><p className="polygon-small">Materialwahl dokumentiert den Aufbau. Es werden keine unbestätigten Plattentypen oder Hersteller-Bestellnummern erzeugt.</p>
    <h2>Abläufe</h2><p className="polygon-small">x/y ab unten links; Höhe über der gemeinsamen Anfangsoberkante. Höchstens vier Abläufe.</p>
    {p.drains.map(d=><fieldset key={d.id} className={selectedId===d.id?'polygon-selected':''}><legend>{d.id}</legend><div className="polygon-pair"><NumberField label={`${d.id} x (m)`} value={d.x} min={0} max={100} step={.1} onChange={v=>changeDrain(d.id,'x',v)}/><NumberField label={`${d.id} y (m)`} value={d.y} min={0} max={100} step={.1} onChange={v=>changeDrain(d.id,'y',v)}/></div><NumberField label={`${d.id} Anschlusshöhe (mm)`} value={d.offsetMm} min={0} max={1000} step={1} onChange={v=>changeDrain(d.id,'offsetMm',v)}/><div className="polygon-toolbar"><button type="button" onClick={()=>{setSelected(d.id);setPlacing(true)}}>Im Plan setzen</button><button type="button" disabled={p.drains.length<=1} onClick={()=>removeDrain(d.id)}>Entfernen</button></div></fieldset>)}
    <button type="button" disabled={p.drains.length>=4||!model.valid} onClick={addDrain}>+ Ablauf</button>
    <h2>Schnittlinien</h2><p className="polygon-small">Anfang und Ende frei wählen. Außerhalb des Daches bleibt der Schnitt unterbrochen.</p>{p.cuts.map(c=><fieldset key={c.id}><legend>{c.id}1–{c.id}2</legend>{['from','to'].map((side,i)=><div className="polygon-pair" key={side}>{['x','y'].map(key=><NumberField key={key} label={`${c.id}${i+1} ${key} (m)`} value={c[side][key]} min={0} max={100} step={.1} onChange={v=>changeCut(c.id,side,key,v)}/>)}</div>)}{p.cuts.length>1&&<button type="button" onClick={()=>set(current=>({...current,cuts:current.cuts.filter(x=>x.id!==c.id).map((x,i)=>({...x,id:String.fromCharCode(65+i)}))}))}>Schnitt entfernen</button>}</fieldset>)}<button type="button" disabled={p.cuts.length>=3} onClick={addCut}>+ Schnittlinie</button>
   </section>
   <section id="polygon-plan-results" className="polygon-results">
    <a className="polygon-jump calculator-no-print" href="#polygon-plan-inputs">Eingaben bearbeiten ↑</a><h2 tabIndex={-1}>{p.title||'Dachprojekt'}</h2>
    {valid&&<><div className="polygon-stats"><div><strong>{fmt(model.areaM2)} m²</strong><span>Dachfläche ohne Aussparung</span></div><div><strong>{fmt(model.maxThicknessMm)} mm</strong><span>Höchste Gesamtdicke</span></div><div><strong>{fmt(model.totalVolumeM3,3)} m³</strong><span>Geometrisches Dämmvolumen</span></div></div>
     <p>Grunddämmung {fmt(p.baseThicknessMm)} mm + Anfangsdicke {fmt(p.startThicknessMm)} mm; Flächengefälle {fmt(p.slope)} %. Zusatzhöhe {fmt(model.minRiseMm)}–{fmt(model.riseMm)} mm. Dämmstoff: {p.material}. Volumen ohne Verschnitt und Paket-/Plattenoptimierung.</p>
     <div className="polygon-drain-summary"><h3>Anschlussniveaus</h3><ul>{p.drains.map(d=><li key={d.id}>{d.id}: x {fmt(d.x)} m / y {fmt(d.y)} m · Versatz {fmt(d.offsetMm)} mm · Anschlussniveau {fmt(p.baseThicknessMm+p.startThicknessMm+d.offsetMm)} mm</li>)}</ul></div>
     {model.warnings?.length>0&&<section className="polygon-warning" role="status"><h3>Planungshinweise</h3><ul>{model.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul></section>}
     <PolygonRoofViews model={model} cuts={cuts} selectedDrain={selectedId} onSelectDrain={setSelected} placing={placing} onDrainMove={moveDrain} onPlaceDrain={point=>moveDrain(selectedId,point)}/>
     <button className="calculator-no-print" type="button" onClick={()=>download(polygonRoofDxf(model),'application/dxf','hani-tools-dachplan-3d.dxf')}>Dachplan als 3D-DXF herunterladen</button>
    </>}
    <p className="polygon-scope">Geometrische Vorplanung. Unterstützt werden Rechteck- und L-Grundrisse mit bis zu vier Abläufen. Werkseitige Plattenaufteilung, Hindernisse und hydraulische Haupt-/Notentwässerung sind gesondert zu planen. 2-%-Flächengefälle ist keine pauschale Zusage für jeden Fließweg.</p>
   </section>
  </div>
  <style>{`
   .polygon-roof-planner h1{font-size:30px;line-height:1.15;margin:12px 0}.polygon-roof-planner h2{font-size:20px;font-weight:750;margin:18px 0 10px}.polygon-roof-planner h3{font-size:16px;font-weight:700;margin:12px 0 8px}.polygon-roof-planner p{line-height:1.5;margin:8px 0}.polygon-roof-planner label{display:block;font-size:13px;font-weight:700;margin:10px 0}.polygon-roof-planner input,.polygon-roof-planner select{display:block;width:100%;padding:10px;border:1px solid #b8cdd5;border-radius:7px;background:white;color:#172b36}.polygon-roof-planner input[aria-invalid=true]{border-color:#ad3929}.polygon-field-error{display:block;margin-top:4px;color:#8f2d22;font-size:12px}.polygon-roof-planner button{min-height:44px;padding:9px 12px;border:1px solid #b8cdd5;border-radius:8px;background:white;color:#174b64;font-weight:700;cursor:pointer;max-width:100%}.polygon-roof-planner button:disabled{opacity:.45;cursor:not-allowed}.polygon-roof-planner button:focus-visible,.polygon-roof-planner input:focus-visible{outline:3px solid #cf752f;outline-offset:2px}.polygon-tabs,.polygon-toolbar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.polygon-tabs [aria-pressed=true]{background:#174b64;color:white}.polygon-results{align-self:start;min-width:0;scroll-margin-top:110px}.polygon-inputs{scroll-margin-top:110px}.polygon-jump{display:inline-flex;align-items:center;min-height:44px;padding:9px 12px;border:1px solid #b8cdd5;border-radius:8px;color:#174b64;font-weight:700;background:white;text-decoration:none}.polygon-planner-grid{display:grid;grid-template-columns:minmax(280px,340px) minmax(0,1fr);gap:24px}.polygon-inputs{background:#f4f8fa;padding:16px;border:1px solid #d9e4e8;border-radius:12px;align-self:start}.polygon-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.polygon-roof-planner fieldset{border:1px solid #c8d8df;border-radius:8px;padding:10px;margin:14px 0;min-width:0}.polygon-roof-planner legend{font-weight:800;padding:0 5px}.polygon-roof-planner .polygon-selected{border:2px solid #19728a}.polygon-roof-planner .polygon-small{font-size:12px;color:#526b78}.polygon-error{background:#fff0ed;color:#8f2d22;padding:16px;border-radius:10px;margin:16px 0}.polygon-warning{background:#fff6dd;padding:14px;border-radius:9px;margin:14px 0}.polygon-help{padding:12px;border:1px solid #c9dce4;border-radius:9px}.polygon-help summary{font-weight:700;cursor:pointer;min-height:32px}.polygon-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.polygon-stats>div{padding:14px;background:#e9f3f6;border-radius:10px}.polygon-stats strong{display:block;font-size:22px}.polygon-stats span{font-size:12px}.polygon-scope{font-size:13px;color:#4c6572;border-top:1px solid #d8e2e7;padding-top:14px}.polygon-file-input{display:none!important}.polygon-cut svg{max-height:100mm}.polygon-roof-planner ul{padding-left:20px;list-style:disc}.polygon-roof-planner li{margin:5px 0}.polygon-drain-summary{font-size:13px}.polygon-top-svg text{font-family:Arial,sans-serif}
   @media(max-width:760px){.polygon-planner-grid{grid-template-columns:1fr}.polygon-stats{grid-template-columns:1fr}.polygon-stats strong{font-size:20px}}
   @media print{.polygon-planner-grid{display:block!important}.polygon-stats{display:grid!important;grid-template-columns:repeat(3,1fr)}.polygon-stats strong{font-size:13pt}.polygon-results{width:100%}.polygon-scope{font-size:9pt}.polygon-roof-planner h1{font-size:20pt!important}}
  `}</style>
 </main>;
}
function NumberField({label,value,onChange,onBlur,min,max,step=.1}){
 const id = useId();
 const format = number => number.toLocaleString('de-DE');
 let error;
 if(value === '') error = 'Bitte einen Wert eingeben.';
 else if(!Number.isFinite(value) || value < min || value > max){
  error = `Erlaubt sind Werte von ${format(min)} bis ${format(max)}.`;
 }
 return <div>
  <label htmlFor={id}>{label}
   <input id={id} type="number" inputMode="decimal" value={value} min={min} max={max} step={step}
    aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
    onChange={event => onChange(event.target.value === '' ? '' : Number(event.target.value))} onBlur={onBlur}/>
  </label>
  {error && <span className="polygon-field-error" id={`${id}-error`}>{error}</span>}
 </div>;
}
