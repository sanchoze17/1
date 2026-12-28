const V = 'gym-v21';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'exdb.js', 'exdb-extra.js', 'exdb-more.js', 'exdb-photo.js', 'floors.js', 'program-default.js', 'foods.js', 'nutrition.js', 'manifest.webmanifest', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/img/')) {
    // pictures: cache first
    e.respondWith(caches.open(V).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
  } else {
    // app files: network first, cache fallback (so updates arrive)
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(res => { if (res.ok) caches.open(V).then(c => c.put(e.request, res.clone())); return res; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
  }
});
