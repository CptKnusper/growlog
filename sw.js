const CACHE = 'growlog-v34';
const SHELL = ['./', './index.html', './style.css', './app.js', './logic.js', './fx.js', './check.js', './art.js', './diag.js', './doctor.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

// Beim Installieren am HTTP-Cache vorbei laden, sonst landet eine alte Version im neuen Cache.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(SHELL.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Seitenaufruf: zuerst Netz (frische Version), offline oder bei langsamem Netz aus dem Cache. Übrige Dateien: Cache zuerst, Netz im Hintergrund.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  if (req.mode === 'navigate') {
    // Antwortet das Netz nicht innerhalb von 2,5 s (schlechter Empfang), startet die App aus dem Cache.
    // Die Netzantwort wird trotzdem noch abgelegt; neue Versionen kommen ohnehin über den Service Worker.
    e.respondWith((async () => {
      const cached = await caches.match('./');
      const net = fetch(req, { cache: 'no-cache' }).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./', copy)); }
        return res;
      });
      if (!cached) return net;
      return Promise.race([net.catch(() => cached), new Promise(r => setTimeout(() => r(cached), 2500))]);
    })());
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const fresh = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || fresh;
  }));
});
