self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('supabase.co')) return;
  e.respondWith(fetch(e.request).then(r => {
    const c = r.clone();
    caches.open('v1').then(h => h.put(e.request, c));
    return r;
  }).catch(() => caches.match(e.request)));
});
