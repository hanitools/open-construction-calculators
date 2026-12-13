import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localAssetNames,matchNavigation} from './offline-policy.mjs';
const scope='https://hanitools.github.io/open-construction-calculators/';
test('asset scan follows local HTML and Vite chunks',()=>assert.deepEqual(localAssetNames('<script src="./demo-oss-abc.js"></script>["x-y.css","./sub-z.js","https://external.test/file.js"]'),['demo-oss-abc.js','sub-z.js','x-y.css']));
test('root and versioned index share offline fallback',()=>{assert.equal(matchNavigation(scope,scope),scope+'index.html');assert.equal(matchNavigation(scope+'index.html?version=5',scope),scope+'index.html')});
test('all seven query routes use the original entry',()=>assert.equal(matchNavigation(scope+'original.html?rechner=%2Ffliesen-schnittplan',scope),scope+'original.html'));
test('never intercept another website or project path',()=>{assert.equal(matchNavigation('https://example.org/index.html',scope),null);assert.equal(matchNavigation('https://hanitools.github.io/other-project/index.html',scope),null)});
test('unknown pages are not redirected to calculator',()=>assert.equal(matchNavigation(scope+'unknown.html',scope),null));

import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function workerFixture(){
 const listeners={},deleted=[],cached=[],cache={addAll:async requests=>{cached.push(...requests.map(r=>r.url))},match:async url=>new Response(String(url))};
 const activated=[];const self={registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{activated.push(true)},addEventListener:(name,fn)=>{listeners[name]=fn}};
 const caches={open:async()=>cache,keys:async()=>['other-project-cache','hanitools-open-construction:'+scope+':previous'],delete:async key=>{deleted.push(key);return true}};
 vm.runInNewContext(readFileSync(new URL('./service-worker.js',import.meta.url),'utf8'),{URL,Request,Response,Set,self,caches,fetch:async()=>{throw Error('offline')}});
 return {listeners,deleted,cached,activated};
}
test('generated worker precaches all six entry pages',async()=>{const f=workerFixture();let p;f.listeners.install({waitUntil:work=>{p=work}});await p;for(const file of ['index.html','original.html','kostenvergleich.html','schichten-uwert.html','materialliste.html','holz-zuschnitt.html'])assert.ok(f.cached.includes(scope+file));assert.ok(f.cached.length>=30)});
test('generated worker serves cached original HTML when query route goes offline',async()=>{const f=workerFixture();let p;f.listeners.fetch({request:{method:'GET',url:scope+'original.html?rechner=%2Ffliesen-rechner',mode:'navigate'},respondWith:x=>{p=x}});assert.equal(await (await p).text(),scope+'original.html')});
test('generated worker leaves unrelated fetches untouched',()=>{const f=workerFixture();for(const u of ['https://external.test/file.js','https://hanitools.github.io/another-project/index.html',scope+'unknown.html']){let handled=false;f.listeners.fetch({request:{method:'GET',url:u,mode:'navigate'},respondWith:()=>{handled=true}});assert.equal(handled,false)}});
test('generated worker removes only this project old caches',async()=>{const f=workerFixture();let p;f.listeners.activate({waitUntil:work=>{p=work}});await p;assert.deepEqual(f.deleted,['hanitools-open-construction:'+scope+':previous'])});

test('generated worker waits for explicit update request',async()=>{const f=workerFixture();f.listeners.message({data:{type:'OTHER'},waitUntil:()=>{throw Error('unexpected activation')}});let p;f.listeners.message({data:{type:'ACTIVATE_UPDATE'},waitUntil:work=>{p=work}});await p;assert.equal(f.activated.length,1)});
