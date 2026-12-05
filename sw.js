/* Service worker: aplikasi tetap bisa dibuka tanpa internet */
const CACHE = 'kasir-v15';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Online: ambil versi terbaru (maks 4 detik) lalu simpan. Offline: pakai simpanan.
// Request ke Google Sheets (domain lain) tidak disentuh.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      // cache:'no-cache' → selalu cek versi terbaru ke GitHub (tidak memakai simpanan browser 10 menit)
      const net = await Promise.race([fetch(e.request.url, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(() => no('timeout'), 4000))]);
      if (net && net.ok) c.put(e.request, net.clone());
      return net;
    } catch (err) {
      return (await c.match(e.request, { ignoreSearch: true }))
        || (e.request.mode === 'navigate' ? await c.match('./index.html') : Response.error());
    }
  })());
});
