const V='gc-v19';
const CORE=['./','index.html','offline.html','style.css','manifest.webmanifest','logo.jpg','icon-192.png','icon-512.png','app1.js','app2.js','auth2.js','app3.js','userprofile.js','fixes.js','buzz.js','searchbar.js','live.js','colony.js','postact.js','profiles.js','engage.js','back.js','pwa.js','report.js'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==V)await caches.delete(k);
    if(self.registration.navigationPreload)await self.registration.navigationPreload.enable().catch(()=>{});
    await self.clients.claim();
  })());
});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.includes('/api/'))return;
  if(r.mode==='navigate'){
    e.respondWith((async()=>{
      try{const res=(await e.preloadResponse)||await fetch(r);const cp=res.clone();caches.open(V).then(c=>c.put('index.html',cp));return res}
      catch{return (await caches.match('index.html'))||(await caches.match('offline.html'))}
    })());return;
  }
  e.respondWith((async()=>{
    const c=await caches.open(V);
    try{const res=await fetch(r,{cache:'no-cache'});if(res.ok)c.put(r,res.clone());return res}
    catch{const hit=await c.match(r,{ignoreSearch:true});return hit||Response.error()}
  })());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    if(e.action==='stop'){l.forEach(c=>c.postMessage({type:'gc-stop'}));return}
    if(l.length){l.forEach(c=>c.postMessage({type:'gc-wake'}));return l[0].focus()}
    return clients.openWindow('./');
  }));
});
