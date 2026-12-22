'use strict';
const scope=self.registration.scope,prefix='tile-atelier:'+scope+':',id=prefix+'v8.5';
const assets=['./','/assets/pare-input.js','/assets/pare-links.css','/assets/pare-links.js','hero.png','island.png','house.png','tree.png','box.png','sign.png','village.png','index.html','style.css','OFL.txt','icons-license.txt','font.js','engine-data.js','adventure.js','core.js','sound.js','project-file.js','shelf.js','app.js','offline.js'].map(p=>new URL(p,scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(prefix)&&k!==id).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!assets.includes(e.request.url))return;
 e.respondWith(caches.open(id).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request))));
});
