/**
 * Service Worker: Ṣinā‘at al-Ḥayāh PWA
 * Offline-First dengan Perlindungan Penuh Anti-Redirect Cloudflare Pages
 */

const CACHE_NAME = 'sinaat-pwa-v27';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './infografik',
  './infografik.html',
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

// Buang flag redirected dengan selamat untuk menghapuskan ralat ERR_FAILED pada Cloudflare Pages
async function toCleanResponse(response) {
  if (!response) return response;
  if (!response.redirected && response.status >= 200 && response.status < 400) return response;
  if (response.status < 200 || response.status > 599) return response;
  try {
    const buffer = await response.clone().arrayBuffer();
    const headers = new Headers(response.headers);
    return new Response(buffer, {
      status: 200,
      statusText: 'OK',
      headers
    });
  } catch (e) {
    return response;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[ServiceWorker] Caching App Shell and Offline Assets (v27)');
      await Promise.allSettled(
        ASSETS_TO_CACHE.map(async (url) => {
          try {
            const req = new Request(url, { cache: 'reload', redirect: 'follow' });
            const res = await fetch(req);
            if (res && res.ok) {
              const clean = await toCleanResponse(res);
              await cache.put(url, clean);
            }
          } catch (err) {
            console.warn('[ServiceWorker] Gagal cache aset:', url, err);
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
            console.log('[ServiceWorker] Removing old cache', key);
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

  // 1. Permintaan navigasi halaman (/ , /index.html, /infografik, /infografik.html):
  // Menangani redirect Cloudflare Pages secara telus tanpa ERR_FAILED
  if (event.request.mode === 'navigate') {
    const isInfografik = url.pathname.includes('infografik');
    const targetUrl = isInfografik ? './infografik' : './';
    const fallbackTarget = isInfografik ? './infografik.html' : './index.html';

    event.respondWith(
      fetch(event.request, { redirect: 'follow' })
        .then(async (networkResponse) => {
          const clean = await toCleanResponse(networkResponse);
          if (clean && clean.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(event.request, clean.clone());
            cache.put(targetUrl, clean.clone());
            cache.put(fallbackTarget, clean.clone());
          }
          return clean;
        })
        .catch(async () => {
          const cached = (await caches.match(targetUrl)) || 
                         (await caches.match(fallbackTarget)) || 
                         (await caches.match(event.request, { ignoreSearch: true }));
          if (cached) return toCleanResponse(cached);
          return Response.error();
        })
    );
    return;
  }

  // 2. Aset statik (CSS, JS, Data, Ikon): Cache-first dengan anti-redirect sanitization
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) {
        return toCleanResponse(cachedResponse);
      }
      return fetch(event.request, { redirect: 'follow' }).then(async (networkResponse) => {
        if (!networkResponse || !networkResponse.ok) {
          return networkResponse;
        }
        const clean = await toCleanResponse(networkResponse);
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, clean.clone());
        return clean;
      }).catch(async () => {
        const acceptHeader = event.request.headers.get('accept') || '';
        if (acceptHeader.includes('text/html')) {
          const isInfografik = url.pathname.includes('infografik');
          const fallback = isInfografik ? await caches.match('./infografik.html') : await caches.match('./');
          if (fallback) return toCleanResponse(fallback);
        }
        return Response.error();
      });
    })
  );
});
