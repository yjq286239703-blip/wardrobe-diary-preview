'use strict';
// Only cache the known public build files. No weather, user images, API or form requests.
const PREFIX='wardrobe-diary-v1-';
const CACHE=PREFIX+'c9dfeff4c87b5e66';
const ASSETS=["./AREA-LICENSE.txt","./app.js","./assets/atlas-00.webp","./assets/atlas-01.webp","./assets/atlas-02.webp","./assets/atlas-03.webp","./assets/atlas-04.webp","./assets/atlas-05.webp","./assets/atlas-06.webp","./assets/atlas-07.webp","./assets/atlas-08.webp","./assets/atlas-09.webp","./assets/atlas-10.webp","./assets/atlas-11.webp","./assets/atlas-12.webp","./assets/atlas-13.webp","./assets/atlas-14.webp","./assets/atlas-15.webp","./assets/atlas-16.webp","./assets/atlas-17.webp","./assets/atlas-18.webp","./assets/atlas-19.webp","./assets/atlas-20.webp","./assets/atlas-21.webp","./assets/atlas-22.webp","./assets/look-00.webp","./assets/look-01.webp","./assets/look-02.webp","./assets/look-03.webp","./assets/look-04.webp","./assets/look-05.webp","./assets/look-06.webp","./assets/look-07.webp","./assets/look-08.webp","./assets/look-09.webp","./assets/look-10.webp","./assets/look-11.webp","./assets/look-12.webp","./assets/look-13.webp","./assets/look-14.webp","./assets/look-15.webp","./assets/look-16.webp","./assets/look-17.webp","./assets/look-18.webp","./assets/look-19.webp","./assets/look-20.webp","./assets/look-21.webp","./assets/look-22.webp","./assets/look-23.webp","./assets/look-24.webp","./assets/look-25.webp","./assets/look-26.webp","./assets/look-27.webp","./assets/look-28.webp","./assets/look-29.webp","./assets/look-30.webp","./assets/look-31.webp","./assets/outfit-00.css","./assets/outfit-01.css","./assets/outfit-02.css","./assets/outfit-03.css","./assets/outfit-04.css","./assets/outfit-05.css","./assets/outfit-06.css","./assets/outfit-07.css","./assets/outfit-09.css","./assets/outfit-10.css","./assets/outfit-11.css","./assets/outfit-12.css","./assets/outfit-13.css","./assets/outfit-14.css","./assets/outfit-15.css","./assets/outfit-16.css","./assets/outfit-17.css","./assets/outfit-18.css","./assets/outfit-19.css","./assets/outfit-20.css","./assets/outfit-21.css","./assets/outfit-22.css","./assets/outfit-23.css","./assets/outfit-24.css","./assets/outfit-25.css","./assets/outfit-26.css","./assets/outfit-27.css","./assets/outfit-28.css","./assets/outfit-29.css","./assets/outfit-30.css","./assets/outfit-31.css","./assets/outfit-32.css","./assets/outfit-33.css","./assets/outfit-34.css","./assets/outfit-35.css","./catalog.js","./daybook.css","./daybook.js","./first-look.css","./icon.svg","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./index.html","./manifest.webmanifest","./mobile.css","./mobile.js","./style.css"];
const entry=new URL('./',self.registration.scope).href;
const html=new URL('./index.html',entry).href;
const urls=new Set(ASSETS.map(name=>name==='./index.html'?entry:new URL(name,entry).href));
// first-look.css carries the visible outfit. Larger sheets load on demand.
const startup=[...urls].filter(url=>!url.slice(entry.length).startsWith('assets/'));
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
    let response;
    try{
      response=await fetch(req);
    }catch{
      // A full-size sheet may not be cached. Let the viewer keep its compact
      // preview without rejecting a service-worker event in WebKit.
      return {response:new Response('请联网后重试。',{status:503,headers:{
        'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'
      }})};
    }
    if(!store||!response.ok||response.redirected||response.status!==200||u.search)return {response};
    const save=store.put(match,response.clone()).catch(()=>{});
    return {response,save};
  })();
  event.respondWith(work.then(result=>result.response));
  event.waitUntil(work.then(result=>result.save).catch(()=>{}));
});
