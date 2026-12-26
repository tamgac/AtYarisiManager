/* At Sahibi Menajeri - servis çalışanı.
   Kural: önce ağ, olmazsa önbellek. Çevrimiçiyken her dosya sunucuyla karşılaştırılır (değişmediyse yeniden indirilmez),
   böylece oyun her açılışta güncel sürümle gelir; internet yokken son indirilen kopya açılır.
   Yalnız oyunun kendi adresindeki GET isteklerine dokunur; online lig sunucusuna giden isteklere karışmaz. */
const AD="atmenajer-1";
self.addEventListener("install",e=>{self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==AD)await caches.delete(k);
  await self.clients.claim();})());});
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  if(r.headers.has("range"))return; /* spiker adları büyük dosyadan parça parça istenir; araya girilirse dosyanın tamamı iner */
  const anahtar=u.origin+u.pathname; /* ?v=9 gibi ekler aynı dosyadır */
  e.respondWith((async()=>{
    const c=await caches.open(AD);
    try{
      const taze=await fetch(u.href,{cache:"no-cache",credentials:"same-origin"});
      if(taze&&taze.status===200)c.put(anahtar,taze.clone()).catch(()=>{});
      return taze;
    }catch(err){
      const eski=await c.match(anahtar);
      if(eski)return eski;
      throw err;
    }
  })());
});
