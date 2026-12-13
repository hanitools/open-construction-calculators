import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localAssetNames,matchNavigation,HTML_ENTRIES} from './offline-policy.mjs';
const scope='https://hanitools.github.io/open-construction-calculators/';
test('asset scan follows local HTML and Vite chunks',()=>assert.deepEqual(localAssetNames('<script src="./demo-oss-abc.js"></script>["x-y.css","./sub-z.js","https://external.test/file.js"]'),['demo-oss-abc.js','sub-z.js','x-y.css']));
test('root and versioned index share offline fallback',()=>{assert.equal(matchNavigation(scope,scope),scope+'index.html');assert.equal(matchNavigation(scope+'index.html?version=5',scope),scope+'index.html')});
test('all seven query routes use the original entry',()=>assert.equal(matchNavigation(scope+'original.html?rechner=%2Ffliesen-schnittplan',scope),scope+'original.html'));
test('never intercept another website or project path',()=>{assert.equal(matchNavigation('https://example.org/index.html',scope),null);assert.equal(matchNavigation('https://hanitools.github.io/other-project/index.html',scope),null)});
test('unknown pages are not redirected to calculator',()=>assert.equal(matchNavigation(scope+'unknown.html',scope),null));

import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {staticEntries} from './static-directory.mjs';
function workerFixture({badAsset=false,networkHtml=null}={}){
 const listeners={},deleted=[],cached=[],stored=new Map();
 const local=file=>readFileSync(new URL('./'+file,import.meta.url));
 const cache={put:async(url,response)=>{cached.push(url);stored.set(url,response.clone())},match:async url=>stored.get(String(url))?.clone()??(String(url).endsWith('.html')?new Response('<!doctype html><html><body>'+String(url)+'</body></html>'):undefined)};
 const activated=[];const self={registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{activated.push(true)},addEventListener:(name,fn)=>{listeners[name]=fn}};
 const caches={open:async()=>cache,keys:async()=>['other-project-cache','hanitools-open-construction:'+scope+':previous'],delete:async key=>{deleted.push(key);return true}};
 const fetch=async req=>{
  if(req.mode==='navigate'){if(networkHtml!==null)return new Response(networkHtml);throw Error('offline')}
  const file=new URL(req.url).pathname.slice(new URL(scope).pathname.length);
  return new Response(badAsset&&file==='index.html'?'':local(file));
 };
 vm.runInNewContext(readFileSync(new URL('./service-worker.js',import.meta.url),'utf8'),{URL,Request,Response,Set,Uint8Array,crypto:webcrypto,self,caches,fetch});
 return {listeners,deleted,cached,activated};
}
test('generated worker precaches all six entry pages',async()=>{const f=workerFixture();let p;f.listeners.install({waitUntil:work=>{p=work}});await p;for(const file of ['index.html','original.html','kostenvergleich.html','schichten-uwert.html','materialliste.html','holz-zuschnitt.html'])assert.ok(f.cached.includes(scope+file));assert.ok(f.cached.length>=30)});
test('generated worker serves cached original HTML when query route goes offline',async()=>{const f=workerFixture();let p;f.listeners.fetch({request:{method:'GET',url:scope+'original.html?rechner=%2Ffliesen-rechner',mode:'navigate'},respondWith:x=>{p=x}});assert.match(await (await p).text(),/original\.html/)});
test('generated worker leaves unrelated fetches untouched',()=>{const f=workerFixture();for(const u of ['https://external.test/file.js','https://hanitools.github.io/another-project/index.html',scope+'unknown.html']){let handled=false;f.listeners.fetch({request:{method:'GET',url:u,mode:'navigate'},respondWith:()=>{handled=true}});assert.equal(handled,false)}});
test('generated worker removes only this project old caches',async()=>{const f=workerFixture();let p;f.listeners.activate({waitUntil:work=>{p=work}});await p;assert.deepEqual(f.deleted,['hanitools-open-construction:'+scope+':previous'])});

test('generated worker waits for explicit update request',async()=>{const f=workerFixture();f.listeners.message({data:{type:'OTHER'},waitUntil:()=>{throw Error('unexpected activation')}});let p;f.listeners.message({data:{type:'ACTIVATE_UPDATE'},waitUntil:work=>{p=work}});await p;assert.equal(f.activated.length,1)});

test('static directory contains all live calculator links even without JS',()=>{const entries=staticEntries(readFileSync(new URL('./demo.js',import.meta.url),'utf8'));const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');assert.equal(entries.length,Number(readFileSync(new URL('./demo.js',import.meta.url),'utf8').match(/(\d+) kostenlose Rechner/)[1]));for(const e of entries)assert.ok(html.includes(e.href.replaceAll('&','&amp;')));assert.ok(html.includes('id="app-health"'))});
test('blank online HTML falls back to usable offline page',async()=>{const f=workerFixture({networkHtml:''});let p;f.listeners.fetch({request:{method:'GET',url:scope+'index.html',mode:'navigate'},respondWith:x=>p=x});assert.match(await(await p).text(),/<html>/)});
test('invalid bytes cause offline installation to fail instead of caching corrupt assets',async()=>{const f=workerFixture({badAsset:true});let p;f.listeners.install({waitUntil:x=>p=x});await assert.rejects(p,/integrity check/);assert.equal(f.deleted.length,1)});
test('valid online HTML takes precedence over cached previous pages',async()=>{const f=workerFixture({networkHtml:'<!doctype html><html><body>new release</body></html>'});let p;f.listeners.fetch({request:{method:'GET',url:scope+'index.html',mode:'navigate'},respondWith:x=>p=x});assert.match(await(await p).text(),/new release/)});

test('all supplemental pages have independent startup recovery',()=>{for(const file of HTML_ENTRIES.filter(x=>x!=='original.html')){const html=readFileSync(new URL('./'+file,import.meta.url),'utf8');assert.ok(html.includes('id="app-health"'),file);assert.ok(html.includes('src="./app-health.js"'),file)}});
