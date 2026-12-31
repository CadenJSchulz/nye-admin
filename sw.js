/* Keeps the guest site working with no signal. Pages come from the network first, so every push still shows up right away;
   the saved copy is only used when there is no connection or it stalls. Guest data is not stored here (guest.js keeps it). */
const C="nye-1",FONTS="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Manrope:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
const isFont=u=>u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com";
async function fonts(c){
  const r=await fetch(FONTS);if(!r.ok)return;const css=await r.clone().text();await c.put(FONTS,r);
  const u=[...new Set([...css.matchAll(/\/\* latin \*\/[^}]*?url\(([^)]+)\)/g)].map(m=>m[1]))];
  await Promise.all(u.map(x=>c.add(x)));
}
self.addEventListener("install",e=>{e.waitUntil((async()=>{
  const c=await caches.open(C);await c.add(new Request("./",{cache:"reload"}));
  await Promise.allSettled([fonts(c),c.add("apple-touch-icon.png"),c.add("vibance.png"),c.add("sound.m4a")]);
  await self.skipWaiting();
})())});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith("nye-")&&k!==C)await caches.delete(k);
  await self.clients.claim();
})())});
async function page(e){
  const c=await caches.open(C),net=fetch(e.request.url,{cache:"no-cache"}).then(async r=>{if(r.ok&&!r.redirected)await c.put("./",r.clone());return r});
  e.waitUntil(net.catch(()=>{}));
  try{const r=await Promise.race([net,new Promise((_,x)=>setTimeout(x,4000))]);if(r.status<500)return r}catch(_){}
  return(await c.match("./"))||net;
}
async function asset(e){
  const c=await caches.open(C),hit=await c.match(e.request.url);if(hit)return hit;
  const r=await fetch(e.request);if(r.ok&&r.status===200)e.waitUntil(c.put(e.request.url,r.clone()));return r;
}
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;const u=new URL(e.request.url);
  if(e.request.mode==="navigate"&&u.origin===location.origin)e.respondWith(page(e));
  else if(isFont(u)||(u.origin===location.origin&&/\.(png|jpg|m4a)$/.test(u.pathname)))e.respondWith(asset(e));
});
