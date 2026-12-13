// URL matching shared by the deterministic service worker build and unit tests.
export const HTML_ENTRIES=['index.html','original.html','kostenvergleich.html','schichten-uwert.html','materialliste.html','holz-zuschnitt.html','hani-plan-flaechen.html','hani-plan-grz.html','hani-plan-treppe.html','hani-plan-kosten.html','hani-plan-hoai.html','hani-plan-grundriss.html','hani-plan-holzrahmen.html','hani-plan-dachstudio.html','hani-plan-carport.html','hani-plan-wandaufbau.html','hani-plan-schrank.html','hani-plan-plattenzuschnitt.html','hani-plan-holzverbindungen.html','hani-plan-studio.html','hani-plan-carport-assistent.html'];
export function localAssetNames(content){
 const pattern=/["'](?:\.\/)?([\w.-]+\.(?:js|css|svg|webmanifest))["']/g;
 return [...new Set(Array.from(content.matchAll(pattern),m=>m[1]))].sort();
}
export function matchNavigation(url,scope){
 const u=new URL(url),s=new URL(scope);
 if(u.origin!==s.origin||!u.pathname.startsWith(s.pathname))return null;
 const path=u.pathname.slice(s.pathname.length);
 if(path===''||HTML_ENTRIES.includes(path))return new URL(path||'index.html',s).href;
 return null;
}
