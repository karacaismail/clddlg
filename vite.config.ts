import { createHash } from 'node:crypto';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Derleme sırasında `sw.js` dosyasını üretir.
 * Bu dosya formun bütün parçalarını cihaza kaydeder. Form sonra internetsiz açılır.
 * Dosya cevapları kaydetmez. Yalnız sayfanın kendi dosyalarını kaydeder.
 */
function offline(): Plugin {
  return {
    name: 'offline-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Oyun efektleri koşullu iner. Bu yüzden önceden kaydedilmez.
      // Bir cihaz efekt dosyasını indirince hizmet işçisi dosyayı o an kaydeder.
      // Önceden kaydedilen dosyalar: giriş dosyası ve onun doğrudan bağlı olduğu dosyalar.
      const eager = new Set<string>();
      const walk = (f: string) => {
        const c = bundle[f];
        if (!c || eager.has(f)) return;
        eager.add(f);
        if (c.type === 'chunk') c.imports.forEach(walk);
      };
      for (const [f, c] of Object.entries(bundle)) if (c.type === 'chunk' && c.isEntry) walk(f);
      const lazy = new Set(Object.entries(bundle).filter(([f, c]) => c.type === 'chunk' && !eager.has(f)).map(([f]) => f));
      const files = ['./', './index.html', ...Object.keys(bundle).filter((f) => f !== 'index.html' && !lazy.has(f)).map((f) => `./${f}`)].sort();
      const version = createHash('sha256').update(files.join('|')).digest('hex').slice(0, 12);
      const source = `const PREFIX = 'clddlg-';
const CACHE = PREFIX + '${version}';
const FILES = ${JSON.stringify(files)};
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
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// Göreli taban yolu, sayfanın GitHub Pages alt klasöründe de çalışmasını sağlar.
export default defineConfig({ base: './', plugins: [react(), offline()] });
