// Generate a crawlable fallback from the existing calculator declarations.
// No code is executed from the source file: only fixed declaration formats are parsed.
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function staticEntries(source){
 const get=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a+start.length);if(a<0||b<0)throw Error('Directory declarations not found');return source.slice(a,b)};
 const configs=get('const configs={','const labels=');
 const meta=get('const meta={','const originals=');
 const originals=get('const originals=[','let lng=');
 const declaration=source.split('\n').find(s=>s.includes('const entries=['));
 if(!declaration)throw Error('Directory entries not found');
 const desc=Object.fromEntries([...meta.matchAll(/^\s*(\w+):\['[^']+','([^']+)'/gm)].map(m=>[m[1],m[2]]));
 const special=[...declaration.matchAll(/href:'(\.\/[\w.-]+\.html)',g:'[^']+',name:tr\('([^']+)','[^']+'\),desc:tr\('([^']+)'/g)].map(m=>({href:m[1],name:m[2],desc:m[3]}));
 const original=[...originals.matchAll(/^\s*\['([\w-]+)','[^']+','([^']+)','[^']+','([^']+)'/gm)].map(m=>({href:'./original.html?rechner='+encodeURIComponent('/'+m[1]),name:m[2],desc:m[3]}));
 const scalar=[...configs.matchAll(/^\s*(\w+):\['([^']+)'/gm)].map(m=>({href:'./index.html?calculator='+encodeURIComponent(m[1])+'#workspace',name:m[2],desc:desc[m[1]]??'Bedarfsrechner'}));
 if(special.length<7||original.length!==7||scalar.length!==20)throw Error('Static directory is incomplete');
 const entries=[...special,...original,...scalar];
 if(new Set(entries.map(e=>e.href)).size!==entries.length)throw Error('Duplicate fallback links');
 return entries;
}
export function staticDirectoryHTML(entries){return entries.map(x=>'<a class="directory-card" href="'+escape(x.href)+'"><strong>'+escape(x.name)+'</strong><span>'+escape(x.desc)+'</span></a>').join('\n')}
