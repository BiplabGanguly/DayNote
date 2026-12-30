// Only the application shell is cached here. Private note data lives in IndexedDB;
// the API is deliberately never intercepted or cached by this service worker.
const CACHE='daynote-shell-v2';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 const response=await fetch('/',{cache:'reload'});
 if(!response.ok)throw Error('Unable to cache app shell');
 const html=await response.clone().text();await cache.put('/',response);
 const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1]);
 await cache.addAll([...new Set([...assets,'/favicon.svg'])]);await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('daynote-shell-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return;
 if(req.mode==='navigate'){event.respondWith(fetch(req).catch(()=>caches.open(CACHE).then(c=>c.match('/'))));return}
 if(url.pathname.startsWith('/assets/')||url.pathname==='/favicon.svg')event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(req);if(cached)return cached;const res=await fetch(req);if(res.ok)await cache.put(req,res.clone());return res})());
});
