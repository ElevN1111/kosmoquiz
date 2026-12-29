/* Kosmoquiz : fonctionnement sans Internet.
   Le jeu et version.json passent d'abord par le réseau (pour recevoir les mises à jour),
   puis la copie en cache sert si on est hors ligne. Le reste : cache d'abord. */
const CACHE='kosmoquiz-v1';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
function networkFirst(req){
  const u=new URL(req.url),key=u.origin+u.pathname;
  return fetch(req).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(key,cp));}return r;})
    .catch(()=>caches.match(key).then(r=>r||(req.mode==='navigate'?caches.match(new URL('./index.html',self.registration.scope).href):undefined)).then(r=>r||Response.error()));
}
function cacheFirst(req){
  return caches.match(req).then(hit=>hit||fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque')){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return r;}));
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin===location.origin){
    if(req.mode==='navigate'||/\.(html|json)$/.test(u.pathname)||u.pathname.endsWith('/'))return e.respondWith(networkFirst(req));
    return e.respondWith(cacheFirst(req));
  }
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith(cacheFirst(req));
});
