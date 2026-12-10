// Offline cache for the presentation. The version changes whenever a file changes.
const CACHE = 'espana-turismo-ba9f156cf2';
const FILES = [
 "./",
 "fonts/dm-sans-latin-400-normal.woff2",
 "fonts/dm-sans-latin-500-normal.woff2",
 "fonts/dm-sans-latin-700-normal.woff2",
 "fonts/dm-serif-display-latin-400-normal.woff2",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "img/09cd50bcdf0e177fe636d7a6c28cc801.jpg",
 "img/2f6d92be5f9cf999cd10ab6361c31750.jpg",
 "img/3ac46b8c5db57d6c10ffb086c9e695f4.jpg",
 "img/453840e784f5b81e811c2aaa30453ca9.jpg",
 "img/643a2ad4b62ac0edcb95a80eb1aec899.jpg",
 "img/6f5f63b9209dc1dc4a55912817c36531.jpg",
 "img/79c1be1f1cb4fb25f52de6cb006fc79d.jpg",
 "img/8d3fd11e894b61fb570ba2d5c506706f.jpg",
 "img/91be35880790f0b87c418c43f57f4131.jpg",
 "img/9a8dd4b9a2fca94173a6ab02d3bdd938.jpg",
 "img/a1d23f99569eed9e2130ec71ad927143.jpg",
 "img/a6574ebd680b98ab6b0d103b25a1ab69.jpg",
 "img/c0e5ab3f66f2710af55fef9cc85aa308.jpg",
 "img/c249dbae12aab6b9385fa644305f94a7.jpg",
 "img/c92522572a7d4541f10a69d4fdc1a135.jpg",
 "img/de7942aae82e3ba52a321320c88cd800.jpg",
 "img/e6bfad62a25c5ade58fc577b31778c47.jpg",
 "img/e8df4ac109547fa21ba3eb7cedadea14.jpg",
 "img/mapa-espana.svg",
 "index.html",
 "manifest.webmanifest"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('espana-turismo-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // network first for the page, so a new version shows up; cache when offline
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./', copy));
        return res;
      }).catch(() => caches.match('./'))
    );
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
