
const prefix='s2f-'+self.registration.scope+'-',cacheName=prefix+'1.0.0';
const resources=['./','index.html','style.css','400Regular.woff','700Bold.woff','mark.svg','bell.png','icon-192.png','icon-512.png','manifest.webmanifest','exercises.js','videos.js','engine.js','ui.js','training.js','activity.js','app.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(resources)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||!resources.some(r=>new URL(r,self.registration.scope).pathname===u.pathname&&u.origin===self.location.origin))return;
 e.respondWith(caches.open(cacheName).then(async c=>{
  try{
   const r=await fetch(e.request);
   if(r.ok&&!r.redirected)await c.put(u.pathname,r.clone());
   if(r.status>=500)return await c.match(u.pathname)||r;
   return r
  }catch{return await c.match(u.pathname)||Response.error()}
 }))
})

