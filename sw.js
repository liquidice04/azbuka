// Activate only after we have a complete, matching copy of this deployment.
const assets={"index.html":"fcb82b968dd3d4d3c26b85f60a0e32a5a16dd6ea0c3eb60b122cea832aa7abe9","manifest.webmanifest":"1494734bb34e5aa7f312b3834288d8ff5057c9cdbbc6b6bd15d2b3b435c16d92","icon180.png":"1fa913dbd9de075f77d684bbbf3734bc031679399b1df7207ba295be28a6b9b2","icon192.png":"d55820a0c9435ec5d565df8db8d3776aac6aa21cfae6eeac07497e85d3dbdd48","icon512.png":"515f3b02ed10643ed9e2592194cdb84b1c6bf6605f4f45b8a0c51e0f6f554c8f"};
const base=new URL(self.registration.scope);
const prefix='azbuka-web-'+base.pathname+'-';
const cacheName=prefix+assets['index.html'].slice(0,16);
const urlFor=file=>new URL(file,base).href;
async function download(file){
 const url=new URL(file,base);
 url.searchParams.set('build',assets[file].slice(0,16));
 const response=await fetch(url,{cache:'no-store'});
 if(!response.ok)throw new Error('Unavailable asset '+file);
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==assets[file])throw new Error('Inconsistent asset '+file);
 return [urlFor(file),response]
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const parts=await Promise.all(Object.keys(assets).map(download));
 const cache=await caches.open(cacheName);
 await Promise.all(parts.map(([url,response])=>cache.put(url,response)));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 const old=(await caches.keys()).filter(key=>key!==cacheName&&
   (key.startsWith(prefix)||key==='azbuka-341c58b39559'));
 await Promise.all(old.map(async key=>{
  if(await (await caches.open(key)).match(urlFor('index.html')))await caches.delete(key)
 }))
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
 const path=url.pathname.slice(base.pathname.length)||'index.html';
 if(!Object.prototype.hasOwnProperty.call(assets,path))return;
 event.respondWith((async()=>{
  const cached=await caches.match(urlFor(path),{cacheName});
  return cached||fetch(request)
 })())
});
