// 電波が無くても遊べるようにする。つながる時はいつも新しい版を取り、だめな時だけ取っておいた版を出す
const NAME='pon', PAGE='./index.html';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.addAll([PAGE,'./app.webmanifest','./icon.png'].map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname),mine=u.href.startsWith(self.registration.scope);if(!font&&!mine)return;
  const key=mine&&/\/(index\.html)?$/.test(u.pathname)?PAGE:r;
  e.respondWith((async()=>{const c=await caches.open(NAME),old=await c.match(key);
    if(font&&old)return old; // 字の形は変わらないので、一度取ったら使い続ける
    const net=fetch(r,mine?{cache:'no-cache'}:{}).then(async x=>{if(x.ok)await c.put(key,x.clone());return x});
    if(!old)return net;
    // 電波が弱くて4秒返らなければ、取っておいた版で始める
    return Promise.race([net.then(x=>x.ok?x:old),new Promise(s=>setTimeout(s,4000,old))]).catch(()=>old)})())});
