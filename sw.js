const cache='pesu-v2'
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg'])))
self.onfetch=e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))}
