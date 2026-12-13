const C='xiaoyuan-38daca78';
const FILES=["./", "index.html", "app.js?v=38daca78", "tex/brick.jpg", "tex/door1.jpg", "tex/door2.jpg", "tex/ground.jpg", "tex/lat_cow.jpg", "tex/lat_kit.jpg", "tex/plinth.jpg", "tex/win.jpg", "icon-192.png", "icon-512.png", "manifest.webmanifest"];
self.addEventListener('install',e=>{self.skipWaiting(); e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// 先上网拿最新的，拿不到（没网、网慢）就用手机里存着的那份
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET') return;
  e.respondWith(fetch(e.request).then(r=>{ const cp=r.clone(); caches.open(C).then(c=>c.put(e.request,cp)); return r; }).catch(()=>caches.match(e.request,{ignoreSearch:false}).then(r=>r||caches.match('index.html'))));
});
