/**
 * Service Worker: Ṣinā‘at al-Ḥayāh PWA (v28)
 * Perlindungan Penuh Navigasi Bersih (Clean URLs) & Anti-Redirect Cloudflare Pages
 */

const CACHE_NAME = 'sinaat-pwa-v28';
const ASSETS_TO_CACHE = [
  './',
  './infografik',
  './manifest.json',
  './css/style.css',
  './js/app.js',
  './data/sinaat_data.js',
  './data/sinaat_data.json',
  './data/sinaat_quotes.js',
  './data/sinaat_quotes.json',
  './data/sinaat_glossary.js',
  './data/sinaat_glossary.json',
  './images/cover_sinaat.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[ServiceWorker] Caching clean assets (v28)');
      await Promise.allSettled(
        ASSETS_TO_CACHE.map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'reload' });
            if (res && res.ok) {
              await cache.put(url, res.clone());
            }
          } catch (err) {
            console.warn('[ServiceWorker] Skip cache:', url, err);
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[ServiceWorker] Clearing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Permintaan Navigasi Halaman (Elak 308 redirect Cloudflare secara automatik):
  // Petakan sebarang cubaan akses /index.html atau /infografik.html kepada laluan bersih tempatan
  if (event.request.mode === 'navigate') {
    const isInfografik = url.pathname.includes('infografik');
    const targetKey = isInfografik ? './infografik' : './';

    event.respondWith(
      caches.match(targetKey).then((cached) => {
        if (cached) return cached;
        return fetch(targetKey).then(async (networkRes) => {
          if (networkRes && networkRes.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(targetKey, networkRes.clone());
          }
          return networkRes;
        });
      }).catch(async () => {
        const fallback = await caches.match('./');
        return fallback || Response.error();
      })
    );
    return;
  }

  // 2. Aset Statik (CSS, JS, JSON, Ikon): Cache-first
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then(async (res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, res.clone());
        }
        return res;
      });
    })
  );
});
