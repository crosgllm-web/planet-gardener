// Jeu hors ligne : le réseau d'abord, pour recevoir les mises à jour, sinon la dernière copie gardée.
const CACHE = 'jardinier-1';
const FICHIERS = ['./', 'regles.js', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('jardinier-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), police = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !police)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), copie = await c.match(e.request, { ignoreSearch: !police });
    if (police && copie) return copie;
    const reseau = fetch(e.request).then(async r => { if (r.ok || r.type === 'opaque') await c.put(e.request, r.clone()); return r; });
    if (!copie) return reseau;
    e.waitUntil(reseau.catch(() => {}));
    // réseau trop lent ou absent : on n'attend pas plus de 3 secondes
    return Promise.race([reseau.catch(() => copie), new Promise(ok => setTimeout(ok, 3000, copie))]);
  })());
});
