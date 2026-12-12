const V = 'plateforme-v1';

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => c.addAll(['style.css', 'app.js', 'config.js', 'etudiant.html', 'docteur.html'])).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x != V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

// réseau d'abord, le cache sert quand il n'y a plus de connexion
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('supabase.co')) return;
  e.respondWith(fetch(e.request).then(r => {
    const c = r.clone();
    caches.open(V).then(h => h.put(e.request, c));
    return r;
  }).catch(() => caches.match(e.request)));
});
