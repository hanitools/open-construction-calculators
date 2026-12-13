const status=document.getElementById('offline-status');
const isGerman=()=>document.documentElement.lang!=='en';
function show(ready){
 if(!status)return;
 const text=ready?(isGerman()?'Offline verfügbar – Rechner auf diesem Gerät gespeichert.':'Offline ready — calculators cached on this device.')
                  :(isGerman()?'Offline-Speicher konnte nicht bereitgestellt werden. Online weiter nutzbar.':'Offline cache unavailable. Online use remains available.');
 status.textContent=text;status.hidden=false;
}
if('serviceWorker' in navigator && globalThis.isSecureContext){
 const scope=new URL('./',import.meta.url);
 navigator.serviceWorker.register(new URL('service-worker.js',scope),{scope:scope.pathname})
  .then(()=>navigator.serviceWorker.ready).then(()=>show(true)).catch(()=>show(false));
}
