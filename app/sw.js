'use strict';
const SHELL='qandil-app-shell-v5';
const STATIC=['./','index.html','data.js','../math.js','../scoring.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>Promise.all(STATIC.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!=='qandil-pages-v1'&&k!=='qandil-app-shell-v3').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
function netFirst(req,key,ms){
  const cache=caches.open(SHELL);
  const net=fetch(req).then(r=>{if(r&&r.ok){const cl=r.clone();cache.then(c=>c.put(key,cl));}return r;});
  const fallback=()=>cache.then(c=>c.match(key)).then(h=>h||net);
  return new Promise((res,rej)=>{
    let done=false;const t=setTimeout(()=>{fallback().then(r=>{if(!done){done=true;res(r);}},()=>{});},ms);
    net.then(r=>{if(!done){done=true;clearTimeout(t);res(r);}},()=>{clearTimeout(t);if(!done){done=true;fallback().then(res,rej);}});
  });
}
function staleFirst(req){
  return caches.open(SHELL).then(c=>c.match(req.url).then(h=>{
    const net=fetch(req).then(r=>{if(r&&r.ok)c.put(req.url,r.clone());return r;});
    if(h){net.catch(()=>{});return h;}
    return net;
  }));
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);if(u.origin!==location.origin)return;
  if(u.pathname.endsWith('/data.js')){e.respondWith(netFirst(req,'data.js',5000));return;}
  if(u.pathname.endsWith('/math.js')||u.pathname.endsWith('/scoring.js')){e.respondWith(staleFirst(req));return;}
  if(req.mode==='navigate'&&(u.pathname.endsWith('/app/')||u.pathname.endsWith('/app/index.html'))){e.respondWith(netFirst(req,'index.html',5000));}
});
