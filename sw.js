
const scope=self.registration.scope,version='5.2.1',prefix='s2f-'+scope+'-',cacheName=prefix+version;
const scripts=['style.css','exercises.js','videos.js','engine.js','calibration.js','program.js','conditioning.js','coach.js','storage.js','ui.js','training.js','editor.js','activity.js','progress.js','bench.js','session.js','privacy.js','app.js'];
const resources=['./','index.html','400Regular.woff','700Bold.woff','mark.svg','bell.png','icon-192.png','icon-512.png','manifest.webmanifest',...scripts.map(file=>file+'?v='+version)];
const urls=new Set(resources.map(path=>new URL(path,scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName);
 await Promise.all(old.map(k=>caches.delete(k)));await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!urls.has(req.url))return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  try{
   const response=await fetch(req);
   if(response.ok&&!response.redirected)await cache.put(req,response.clone()).catch(()=>{});
   if(response.status>=500)return await cache.match(req)||response;
   return response
  }catch{return await cache.match(req)||Response.error()}
 })())
})
