const prefix='symphonix-'+self.registration.scope+'-',key=prefix+'CACHE_VERSION'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','index.html','icon-192.png','icon-512.png','manifest.webmanifest']))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
  if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
