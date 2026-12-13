// Independent classic-script fallback. Never removes project drafts.
(()=>{
 const status=document.getElementById('app-health'),message=document.getElementById('app-health-message'),recover=document.getElementById('app-reload');
 if(!status||!message||!recover)return;
 const en=()=>document.documentElement.lang==='en',tr=(d,e)=>en()?e:d;
 const ready=()=>document.documentElement.dataset.appReady==='true';
 function refresh(){status.hidden=ready();if(!ready()){message.textContent=tr('Rechner wird geladen. Falls Eingaben fehlen, Offline-Cache erneuern. Gespeicherte Projektdateien bleiben erhalten; ungespeicherte Eingaben können verloren gehen.','Loading calculator. If inputs are missing, refresh the offline cache. Saved project files are retained; unsaved changes may be lost.');recover.textContent=tr('Offline-Cache erneuern','Refresh offline cache')}}
 window.addEventListener('hani-app-ready',refresh);
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-app-ready']});
 recover.addEventListener('click',async()=>{
  recover.disabled=true;
  try{
   const scope=new URL('./',location.href).href;
   if('serviceWorker' in navigator){for(const r of await navigator.serviceWorker.getRegistrations())if(r.scope===scope)await r.unregister()}
   if('caches' in window){const prefix='hanitools-open-construction:'+scope+':';for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key)}
   const url=new URL(location.href);url.searchParams.set('recovery',String(Date.now()));location.replace(url.href);
  }catch{recover.disabled=false;message.textContent=tr('Aktualisierung fehlgeschlagen. Seite erneut laden.','Refresh failed. Reload the page.')}
 });
 refresh();
})();
