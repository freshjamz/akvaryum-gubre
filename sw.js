// Çevrimdışı çalışma: internet varken her zaman sunucudaki güncel dosya alınır ve önbelleğe yazılır;
// internet yoksa önbellekteki kopya verilir. Yeni sürüm yayınlarken CACHE numarasını artırın.
const CACHE = 'akvaryum-gubre-v10';
const FILES = [
  './', 'index.html', 'css/style.css', 'js/app.js', 'js/calc.js', 'js/units.js', 'lang/tr.js',
  'data/methods.json', 'data/fertilizers.json', 'data/plants.json', 'data/magaza-katalogu.json',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
