/* Hors ligne et rappels. Le message est écrit ici, sur le téléphone, à partir de la copie locale des objectifs. */
const CACHE='nelia-page',ETAT='nelia-etat';
const PAGES=['./','index.html','assets/three.min.js','assets/world.js','assets/sound.js','manifest.webmanifest','icones/192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(PAGES)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// réseau d'abord pour avoir la dernière version, copie locale sinon
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),ici=u.origin===location.origin,police=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(e.request.method!=='GET'||!(ici||police))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),copie=await c.match(e.request,{ignoreSearch:ici});
    if(police&&copie)return copie;
    const net=fetch(e.request,ici?{cache:'no-cache'}:{}).then(r=>{if(r.ok)e.waitUntil(c.put(ici?u.origin+u.pathname:e.request,r.clone()));return r});
    if(!copie)return net;
    return Promise.race([net.catch(()=>copie),new Promise(ok=>setTimeout(ok,4000,copie))]);
  })());
});
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
function message(S,d=new Date()){
  const qui=S?.name||'Ton œuf',moi=S?.user?S.user+', ':'';
  const jour=Object.entries(S?.goals||{}).filter(([,g])=>!g.del&&g.f==='d'),reste=jour.filter(([i,g])=>(S.log[i+'|d'+iso(d)]?.n||0)<g.t).map(([,g])=>g.title);
  if(!jour.length)return [qui,moi+"on se fixe un petit objectif pour aujourd'hui ?"];
  if(!reste.length)return [qui,'Tout est coché ! Passe me voir, si tu veux.'];
  if(reste.length===1)return [qui,`Plus qu'un : ${reste[0]}.`];
  return [qui,d.getHours()<12?`${moi}${reste.length} objectifs nous attendent. On commence par « ${reste[0]} » ?`:`Il reste ${reste.length} objectifs, dont « ${reste[0]} ». Un seul, c'est déjà bien.`];
}
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let S=null;try{S=await (await (await caches.open(ETAT)).match('etat'))?.json()}catch{}
  const [t,body]=message(S);
  await self.registration.showNotification(t.charAt(0).toUpperCase()+t.slice(1),{body,icon:'icones/192.png',badge:'icones/badge.png',tag:'rappel',renotify:true,lang:'fr'});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{
  const l=await self.clients.matchAll({type:'window'});
  return l[0]?l[0].focus():self.clients.openWindow('./');
})())});
