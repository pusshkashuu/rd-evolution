const prefix='rd-shell:'+self.registration.scope+':';
const version=prefix+'3.0.0-evolution.2';
const expected={"app.js":"bbf95024c3c65a946318fb6ded1a2c6e56aa341b3d6c0ef7c73d76d4373bddad","backup.js":"9523f12c32b7190ac0b4f934137ef35dab772d4324137b76f75e0fa9143afd15","community.js":"62fe85ec58b6b29f9823a2a72c2a6087103c911efc13f9a7f78b7a02b6e306d6","config.js":"bba70ae61ed2eb0b69c22303e8d1f48c49be1bd7fd5c4d17d0bf17f30f270742","dashboard.js":"37e940f208bc15c34913faa3ab4e525d5d2ffcb2da1fd55005c93c3ff9f01781","evolution.css":"ac963aa001963a4f3ec0241fe8e8bfdfb42e07f680b4f06bf91d4863c3bdcaa5","index.html":"eb9b4499880dc3adcdf88b0264019bbbe220ee3797d6fa42ff7d961df41df247","insights.js":"faa27aff5e61c671e35e9e00bf42d7a34aade256a6ef00e0bba16663acd2dd95","manifest.webmanifest":"111a09d2d56db3aa706e8af1b11eda1161a76ea75f041bb2649a34028c4f3c89","money.js":"33e5952f9a5ea3d92faa36d22f127b065dd05b4b30bfb17f1cc93d9b1608d1a0","motion.css":"338974e080f1d913887cd675198368e7228eea127a56305bdce4b65d9f320396","motion.js":"3bef01bbdffeeb4ac75b119aaae50c8b75ba1f19c16e2b9bdf0a4554dbc7e814","settings.js":"a6efc5fd0f63fb80a76d5a9a8f9f003372c73477604bb8505700607939172917","start.js":"deac2b2dd7c04017a7b44a19b949a46789acf7923f4ae93fd7b0e3cc76b14f50","storage.js":"c88ef479dedf6f9f674609ca5cb79c6a94e02b423665effb29582f9a40018186","style.css":"6e377c6bd4b2ff38694c4e0a7bfa52c89719246d2f2e145b207e10e01a3e0834","supabase.js":"4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782","sync.js":"1e66058d2687b3cd79e2ba4256ee7e9a32f952ee575a203ff67c11adf309e80a","system.js":"a5d747f74a2f7911f29796cfc15d2e8ab7a9ce5ac51fe0f73e054f7f1f5ab122","training.js":"49a5e6de786b456432a8f907c4977680d8e029198bff66f2367f18790cfd6d64"};
const files=['Archivo.ttf','index.html','app.js','dashboard.js','money.js','evolution.css','settings.js','insights.js','storage.js','backup.js','sync.js','config.js','supabase.js','community.js','system.js','training.js','start.js','style.css','motion.css','motion.js','manifest.webmanifest','rd-silver.jpg','apple-touch-icon-202.png','rd-silver-192.png','rd-silver-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  try{
    await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
    await Promise.all(Object.entries(expected).map(async ([name,hash])=>{
      const response=await cache.match(new URL(name,self.registration.scope));
      const data=(await response.text()).replaceAll(String.fromCharCode(13),'');
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
      if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Incomplete build');
    }));
  }catch(error){await caches.delete(version);throw error}

})()));
self.addEventListener('message',e=>{if(e.data==='apply-update')e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if((key.startsWith(prefix)&&key!==version)||key==='rd-2-shell-2:'+self.registration.scope)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  const path=request.url.slice(self.registration.scope.length).split('?')[0]||'index.html';
  if(!files.includes(path))return;
  event.respondWith(caches.open(version).then(async cache=>(await cache.match(path))||fetch(request)));
});
