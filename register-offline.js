const status=document.getElementById('offline-status');
const german=()=>document.documentElement.lang!=='en';
const tr=(de,en)=>german()?de:en;
let updating=false,lastReady=null,lastRegistration=null;
function show(ready,registration){
 lastReady=ready;lastRegistration=registration;
 if(!status)return;
 status.textContent=ready?tr('Offline verfügbar – Rechner auf diesem Gerät gespeichert.','Offline ready — calculators cached on this device.'):tr('Offline-Speicher konnte nicht bereitgestellt werden. Online weiter nutzbar.','Offline cache unavailable. Online use remains available.');
 status.hidden=false;
 if(ready&&registration?.waiting){
  const notice=document.createElement('span');notice.textContent=' '+tr('Neue Version bereit. Eingaben vor dem Aktualisieren sichern.','Update ready. Save inputs before updating.');
  const button=document.createElement('button');button.type='button';button.textContent=tr('Jetzt aktualisieren','Update now');button.style.marginLeft='8px';
  button.addEventListener('click',()=>{if(!registration.waiting)return;updating=true;button.disabled=true;registration.waiting.postMessage({type:'ACTIVATE_UPDATE'})});
  status.append(notice,button);
 }
}
if('serviceWorker' in navigator && globalThis.isSecureContext){
 const scope=new URL('./',import.meta.url);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updating)location.reload()});
 navigator.serviceWorker.register(new URL('service-worker.js',scope),{scope:scope.pathname})
  .then(registration=>{
   registration.addEventListener('updatefound',()=>{const installing=registration.installing;installing?.addEventListener('statechange',()=>{if(installing.state==='installed'&&navigator.serviceWorker.controller)show(true,registration)})});
   return navigator.serviceWorker.ready.then(()=>show(true,registration));
  }).catch(()=>show(false));
}

new MutationObserver(()=>{if(lastReady!==null)show(lastReady,lastRegistration)}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
