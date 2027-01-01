// Atualize a versão ao publicar novos arquivos.
const CACHE="vou-parar-shell-v3-steady";
const FILES=["./","./index.html","./styles.css","./app.js","./storage.js","./model.js","./motivation.js","./manifest.json","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./icons/apple-touch-icon.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("vou-parar-shell-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin)return;
  const url=new URL(event.request.url),base=new URL(self.registration.scope);
  if(!url.pathname.startsWith(base.pathname))return;
  // Shell consistente: mesma versão de HTML, JS e CSS até o próximo SW.
  if(event.request.mode==="navigate"){event.respondWith(caches.match("./index.html").then(cached=>cached||fetch(event.request)));return;}
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const match=clients.find(c=>c.url.startsWith(self.registration.scope));
    if(match){await match.focus();match.postMessage({type:"OPEN_REVIEW"});}
    else await self.clients.openWindow(new URL("./#checkin",self.registration.scope).href);
  })());
});
