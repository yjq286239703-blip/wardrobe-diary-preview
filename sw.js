'use strict';
// Only cache the known public build files. No weather, user images, API or form requests.
const PREFIX='wardrobe-diary-v1-';
const CACHE=PREFIX+'b7dd388e0383ce15';
const ASSETS=["./AREA-LICENSE.txt","./app.js","./assets/atlas-00.webp","./assets/atlas-01.webp","./assets/atlas-02.webp","./assets/atlas-03.webp","./assets/atlas-04.webp","./assets/atlas-05.webp","./assets/atlas-06.webp","./assets/atlas-07.webp","./assets/atlas-08.webp","./assets/atlas-09.webp","./assets/atlas-10.webp","./assets/atlas-11.webp","./assets/atlas-12.webp","./assets/atlas-13.webp","./assets/atlas-14.webp","./assets/atlas-15.webp","./assets/atlas-16.webp","./assets/atlas-17.webp","./assets/atlas-18.webp","./assets/atlas-19.webp","./assets/atlas-20.webp","./assets/atlas-21.webp","./assets/atlas-22.webp","./assets/look-00.webp","./assets/look-01.webp","./assets/look-02.webp","./assets/look-03.webp","./assets/look-04.webp","./assets/look-05.webp","./assets/look-06.webp","./assets/look-07.webp","./assets/look-08.webp","./assets/look-09.webp","./assets/look-10.webp","./assets/look-11.webp","./assets/look-12.webp","./assets/look-13.webp","./assets/look-14.webp","./assets/look-15.webp","./assets/look-16.webp","./assets/look-17.webp","./assets/look-18.webp","./assets/look-19.webp","./assets/look-20.webp","./assets/look-21.webp","./assets/look-22.webp","./assets/look-23.webp","./assets/look-24.webp","./assets/look-25.webp","./assets/look-26.webp","./assets/look-27.webp","./assets/look-28.webp","./assets/look-29.webp","./assets/look-30.webp","./assets/look-31.webp","./catalog.js","./icon.svg","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./index.html","./manifest.webmanifest","./mobile.css","./mobile.js","./style.css"];
const entry=new URL('./',self.registration.scope).href;
const html=new URL('./index.html',entry).href;
const urls=new Set(ASSETS.map(name=>name==='./index.html'?entry:new URL(name,entry).href));
const firstLook=new Set(['assets/atlas-01.webp','assets/atlas-13.webp','assets/atlas-16.webp']);
const startup=[...urls].filter(url=>{
  const name=url.slice(entry.length);
  return !name.startsWith('assets/')||firstLook.has(name);
});
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const store=await caches.open(CACHE);
  // Avoid starting dozens of parallel transfers on a phone. The browser can
  // reuse fresh responses from this navigation on first install.
  const policy=self.registration.active?'no-cache':'default';
  for(let i=0;i<startup.length;i+=2){
    const next=startup.slice(i,i+2).map(name=>new Request(name,{cache:policy,credentials:'same-origin'}));
    await store.addAll(next);
  }
  if(self.registration.active)await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  for(const key of keys){
    if(key===CACHE||!key.startsWith(PREFIX))continue;
    const candidate=await caches.open(key);
    if(await candidate.match(entry))await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.headers.has('range'))return;
  const u=new URL(req.url);
  if(u.origin!==self.location.origin)return;
  const match=u.origin+u.pathname===html?entry:u.origin+u.pathname;
  if(!urls.has(match))return;
  // A later outfit is cached when displayed. Do not wait for the disk write
  // before returning the network stream to the browser.
  const work=(async()=>{
    let store;
    try{
      store=await caches.open(CACHE);
      const hit=await store.match(match);
      if(hit)return {response:hit};
    }catch{}
    const response=await fetch(req);
    if(!store||!response.ok||response.redirected||response.status!==200||u.search)return {response};
    const save=store.put(match,response.clone()).catch(()=>{});
    return {response,save};
  })();
  event.respondWith(work.then(result=>result.response));
  event.waitUntil(work.then(result=>result.save).catch(()=>{}));
});
