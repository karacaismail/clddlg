const PREFIX = 'clddlg-';
const CACHE = PREFIX + '7c3c3c4ed861';
const FILES = ["./","./assets/index-B97RY9Q2.js","./assets/index-a3iF-gzW.css","./assets/outfit-latin-400-normal-BGsTXAXT.woff2","./assets/outfit-latin-400-normal-DMwTpYkH.woff","./assets/outfit-latin-600-normal-B7SfZ07L.woff2","./assets/outfit-latin-600-normal-BEfTtDA7.woff","./assets/outfit-latin-ext-400-normal-5tcqmc2S.woff2","./assets/outfit-latin-ext-400-normal-DHm7mdGe.woff","./assets/outfit-latin-ext-600-normal-B85nYjL1.woff2","./assets/outfit-latin-ext-600-normal-CWJcPgd7.woff","./index.html"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req).then((res) => {
        if (res.ok) void cache.put(req, res.clone());
        return res;
      });
      if (hit) {
        fresh.catch(() => undefined);
        return hit;
      }
      return fresh.catch(async () => (req.mode === 'navigate' ? (await cache.match('./index.html')) ?? Response.error() : Response.error()));
    }),
  );
});
