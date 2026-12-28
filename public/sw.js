const version='wm-public-atlas-v1'
const assets=['/offline.html','/pwa/countries.json','/pwa/icon-192.png']
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(assets.map(path=>
    new Request(path,{credentials:'omit',cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(key=>key.startsWith('wm-public-atlas-')&&key!==version)
    .map(key=>caches.delete(key)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
  const request=event.request
  const url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==self.location.origin||url.search)return
  if(request.mode==='navigate'&&url.pathname==='/'){
    event.respondWith(fetch(request).catch(()=>caches.match('/offline.html',{cacheName:version})))
  }else if(assets.includes(url.pathname)){
    event.respondWith(caches.match(url.pathname,{cacheName:version}).then(hit=>hit||fetch(request)))
  }
})
