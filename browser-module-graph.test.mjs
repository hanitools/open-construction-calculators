import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {HTML_ENTRIES} from './offline-policy.mjs';
// Link all static browser module entry points without executing DOM operations.
// This catches missing named exports and broken fingerprint references in CI.
test('all public browser entry module graphs link',async()=>{
 const root=new URL('./',import.meta.url);
 const context=vm.createContext({});
 const modules=new Map();
 async function load(url){
  if(!url.href.startsWith(root.href))throw Error('Unexpected external module: '+url.href);
  if(modules.has(url.href))return modules.get(url.href);
  const source=await readFile(url,'utf8');
  const module=new vm.SourceTextModule(source,{context,identifier:url.href});
  modules.set(url.href,module);return module;
 }
 const linker=async(spec,ref)=>load(new URL(spec,ref.identifier));
 for(const page of HTML_ENTRIES){
  const html=await readFile(new URL(page,root),'utf8');
  const matches=[...html.matchAll(/<script[^>]*type="module"[^>]*src="(\.\/[^"]+)"/g)];
  assert.ok(matches.length,page);
  for(const m of matches){const module=await load(new URL(m[1],root));if(module.status==='unlinked')await module.link(linker);assert.equal(module.status,'linked',m[1])}
 }
});
