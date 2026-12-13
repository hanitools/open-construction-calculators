import {createContext,useCallback,useContext,useEffect,useMemo,useReducer,useRef,useState} from 'react';
import {calculatorDefaults,parseCalculatorProject,serializeCalculatorProject} from '@/lib/calculators/calculator-project.mjs';
import styles from './CalculatorWorkbench.module.css';
const Context=createContext(null);
function reducer(s,a){
 if(a.type==='end')return {...s,group:null};
 if(a.type==='undo')return s.past.length?{past:s.past.slice(0,-1),present:s.past.at(-1),future:[s.present,...s.future],group:null}:s;
 if(a.type==='redo')return s.future.length?{past:[...s.past,s.present].slice(-40),present:s.future[0],future:s.future.slice(1),group:null}:s;
 if(a.type==='change'||a.type==='replace'||a.type==='patch'){
  const next=a.type==='replace'?a.values:a.type==='patch'?{...s.present,...a.values}:{...s.present,[a.key]:typeof a.value==='function'?a.value(s.present[a.key]):a.value};
  return {past:a.group&&a.group===s.group?s.past:[...s.past,s.present].slice(-40),present:next,future:[],group:a.group||null};
 }return s;
}
export function CalculatorWorkbench({calculator,children,initialProject,onProjectChange}){
 const [history,dispatch]=useReducer(reducer,null,()=>({past:[],present:initialProject?parseCalculatorProject(JSON.stringify(initialProject),calculator):calculatorDefaults(calculator),future:[],group:null}));const clickGroup=useRef(null),counter=useRef(0);
 useEffect(()=>{if(!onProjectChange)return;try{onProjectChange(JSON.parse(serializeCalculatorProject(calculator,history.present)));}catch{onProjectChange(null);}},[calculator,history.present,onProjectChange]);
 const change=useCallback((key,value)=>dispatch({type:'change',key,value,group:clickGroup.current||key}),[]);
 const value=useMemo(()=>({calculator,history,dispatch,change}),[calculator,history,change]);
 return <Context.Provider value={value}><div style={{display:'contents'}} onBlurCapture={()=>dispatch({type:'end'})} onClickCapture={()=>{const group=`click-${++counter.current}`;clickGroup.current=group;queueMicrotask(()=>{if(clickGroup.current===group)clickGroup.current=null;});}}>{children}</div></Context.Provider>;
}
export function useCalculatorValues() { return useContext(Context)?.history.present; }
export function useCalculatorInput(key){const c=useContext(Context);if(!c)throw Error('Rechner-Arbeitsbereich fehlt.');const change=c.change;const set=useCallback(value=>change(key,value),[change,key]);return [c.history.present[key],set];}
// Multiple example fields are one history operation; preserve inactive measurements.
export function useCalculatorPatch(){
 const c=useContext(Context);if(!c)throw Error('Rechner-Arbeitsbereich fehlt.');const dispatch=c.dispatch;
 return useCallback(values=>dispatch({type:'patch',values}),[dispatch]);
}
export function CalculatorProjectActions({valid=true}){
 const c=useContext(Context);
 return <CalculatorProjectFileActions
  valid={valid}
  filename={`hani-tools-${c.calculator}.json`}
  serialize={()=>serializeCalculatorProject(c.calculator,c.history.present)}
  restore={text=>c.dispatch({type:'replace',values:parseCalculatorProject(text,c.calculator)})}
 >
  <button type="button" disabled={!c.history.past.length} onClick={()=>c.dispatch({type:'undo'})}>Rückgängig</button>
  <button type="button" disabled={!c.history.future.length} onClick={()=>c.dispatch({type:'redo'})}>Wiederholen</button>
 </CalculatorProjectFileActions>;
}

export function CalculatorProjectFileActions({valid,filename,serialize,restore,children}){
 const file=useRef(null);
 const loadRequest=useRef(0);
 const [feedback,setFeedback]=useState(null);

 async function load(input){
  if(!input)return;
  const request=++loadRequest.current;
  try{
   if(input.size>200000)throw Error('Die Projektdatei darf höchstens 200 kB groß sein.');
   const text=await input.text();
   if(request!==loadRequest.current)return;
   restore(text);
   setFeedback({text:'Projektdatei geladen.'});
  }catch(error){
   if(request===loadRequest.current)setFeedback({error:true,text:`${error.message} Vorhandene Eingaben bleiben erhalten.`});
  }finally{
   if(request===loadRequest.current&&file.current)file.current.value='';
  }
 }

 function save(){
  try{
   const url=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}));
   const link=document.createElement('a');
   link.href=url;
   link.download=filename;
   link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   setFeedback(null);
  }catch(error){
   setFeedback({error:true,text:error.message});
  }
 }

 return <section className={`calculator-no-print calculator-project-actions ${styles.projectActions}`} aria-label="Rechnerprojekt bearbeiten">
  <div>
   {children}
   <button type="button" disabled={!valid} onClick={save}>Projektdatei sichern</button>
   <button type="button" onClick={()=>file.current.click()}>Projektdatei laden</button>
   <input ref={file} type="file" accept=".json,application/json" aria-label="Rechner-Projektdatei" hidden onChange={event=>load(event.target.files?.[0])}/>
  </div>
  {feedback?.error
   ? <p role="alert">{feedback.text}</p>
   : <span role="status">{feedback?.text}</span>}
 </section>;
}
