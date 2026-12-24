const CACHE='chan-v160626-1';
const ASSETS=["app.css","app.js","cards.js","cb.js","chan.js","cj.js","coach.js","core.js","doc.html","echarts.min.js","evo.js","favicon.png","gipo.js","gp.js","gpui.js","guide.js","icbc_m30_sample.csv","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","index.html","ipo.js","lab.js","lic.js","manifest.json","review.js","risk.js","samples.js","samples/hk00700_day.csv","samples/hk03690_day.csv","samples/hk09988_day.csv","samples/sh510050_day.csv","samples/sh510050_m30.csv","samples/sh510300_day.csv","samples/sh510300_m30.csv","samples/sh600036_day.csv","samples/sh600519_day.csv","samples/sh600519_m15.csv","samples/sh600519_m30.csv","samples/sh600519_m5.csv","samples/sh601398_day.csv","samples/sh601398_m15.csv","samples/sh601398_m30.csv","samples/sh601398_m5.csv","samples/sz002594_day.csv","samples/sz300750_day.csv","samples/sz300750_m30.csv","samples/usAAPL_OQ_day.csv","samples/usNVDA_OQ_day.csv","samples/usTSLA_OQ_day.csv","ths.js","track.js","wf.js","wfchain476.js","wfledger475.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const u=new URL(req.url);
  if(u.origin!==location.origin) return;
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
    if(res.ok && res.type==='basic'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp));}
    return res;
  }).catch(()=>req.mode==='navigate'?caches.match('./index.html'):null)));
});
