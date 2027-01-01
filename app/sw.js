'use strict';
const scope=self.registration.scope, prefix='atlas4:'+scope+'|', marker=scope+'__active', meta=prefix+'meta';
let activeKey;
async function readActiveKey(){
 const cache=await caches.open(meta);
 const response=await cache.match(marker);
 return response ? await response.text() : null;
}
async function active(){
 if(activeKey===undefined){
  const pending=readActiveKey();
  activeKey=pending;
  try{
   const key=await pending;
   if(activeKey===pending)activeKey=key;
  }catch(error){
   if(activeKey===pending)activeKey=undefined;
   throw error;
  }
 }
 return activeKey;
}
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
async function complete(key){
 if(!key||!await caches.has(key))return false;
 const cache=await caches.open(key);
 const index=await cache.match(scope+'__inventory');
 if(!index)return false;
 const paths=await index.json();
 const saved=new Set((await cache.keys()).map(req=>req.url));
 return paths.includes('Atlas.html')&&paths.every(path=>saved.has(new URL(path,scope).href));
}
let busy=false;
async function checkSingleWindow(){
 const windows=await clients.matchAll({type:'window',includeUncontrolled:true});
 if(windows.filter(client=>client.url.startsWith(scope)&&client.frameType==='top-level').length>1)
  throw Error('Close other Atlas Cosmosis tabs and try again.');
}
async function install(build,port){
 if(busy)throw Error('A download is already running.');
 busy=true;
 let stage;
 try{
  const response=await fetch(scope+'shell.json',{cache:'no-store'});
  const m=await response.json();
  if(!response.ok||m.build!==build||!m.files['Atlas.html']||!/^[a-f0-9]{16}$/.test(build))throw Error('The release changed. Check again.');
  const key=prefix+build;
  const previous=await active();
  if(previous && previous.slice(prefix.length,prefix.length+16)===build && await complete(previous))return;
  await checkSingleWindow();
  const storage=await self.navigator.storage?.estimate?.().catch(()=>null);
  const size=Object.values(m.files).reduce((n,file)=>n+file[0],0);
  if(storage&&storage.quota-storage.usage<size)throw Error('Not enough storage. Free at least '+Math.ceil((size+storage.usage-storage.quota)/1e6)+' MB and try again.');
  // Never write into the cache that currently serves the app.
  stage=previous?.startsWith(key)?key+'|repair-'+Date.now():key;
  const cache=await caches.open(stage);
  let count=0;
  const entries=Object.entries(m.files);
  for(const [path,[size,hash]] of entries){
   const url=new URL(path,scope).href;
   if(!url.startsWith(scope))throw Error('Invalid app path.');
   const r=await fetch(url,{cache:'no-store',redirect:'error'});
   if(!r.ok)throw Error('Could not download '+path);
   const bytes=await r.clone().arrayBuffer();
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   if(bytes.byteLength!==size||digest!==hash)throw Error('File verification failed for '+path);
   await cache.put(url,r);
   port.postMessage({progress:++count,total:entries.length});
  }
  await checkSingleWindow();
  await cache.put(scope+'__inventory',new Response(JSON.stringify(Object.keys(m.files))));
  await (await caches.open(meta)).put(marker,new Response(stage));
  activeKey=stage;
  stage=null;
  for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==meta&&k!==activeKey)await caches.delete(k).catch(()=>{});
 }finally{try{if(stage)await caches.delete(stage)}finally{busy=false}}
}
self.addEventListener('message',e=>{
 const port=e.ports[0];
 if(!port||!e.source?.url.startsWith(scope)||e.source.frameType!=='top-level')return;
 e.waitUntil((async()=>{
  try{
   if(e.data.action==='install')await install(e.data.build,port);
   const key=await active();
   const ready=await complete(key);
   port.postMessage({build:ready?key.slice(prefix.length,prefix.length+16):''});
  }catch(err){port.postMessage({error:err.message})}
 })());
});
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(scope)||req.url===scope+'shell.json')return;
 e.respondWith((async()=>{
  const key=await active();
  const url=new URL(req.url);url.search='';
  const hit=key&&await caches.match(url.href===scope?scope+'index.html':url.href,{cacheName:key});
  if(!hit)return fetch(req);
  const range=req.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/);
  if(!range)return hit;
  const b=await hit.blob(),start=+range[1],end=Math.min(b.size-1,range[2]?+range[2]:b.size-1);
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.size}});
  return new Response(b.slice(start,end+1,b.type),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+b.size,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Type':b.type}});
 })());
});
