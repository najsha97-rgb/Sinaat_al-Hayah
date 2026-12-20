/**
 * Service Worker: Ṣinā‘at al-Ḥayāh PWA (v30)
 * Perlindungan Penuh Navigasi Bersih (Clean URLs) & Keserasian Pelayan Tempatan / Cloudflare Pages
 */

const CACHE_NAME = 'sinaat-pwa-v40-pbi-light-pbi-buku-infaq-v2-softdark2-tb5';
const ASSETS_TO_CACHE = [
  './images/qr-infaq-duitnow.jpg',
  './',
  './infografik.html',
  './manifest.json',
  './images/hero-bg.jpg',
  './images/hero-bg-dark.jpg',
  './images/hero-pattern-bg.jpg',
  './css/style.css?v=40_pbi_light_sd2',
  './js/app.js?v=39_translit_r2',
  './data/sinaat_data.js',
  './data/sinaat_data.json',
  './data/sinaat_quotes.js',
  './data/sinaat_quotes.json',
  './data/sinaat_glossary.js',
  './data/sinaat_glossary.json',
  './data/sinaat_quiz.js?v=38_quiz5jenis',
  './images/cover_sinaat.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon.png',
  './js/baqarah-player.js?v=1',
  './Gagasan_Ummah_Fadhilah_Kuasa_Nasional_dan_PBI.pdf',
];

function unwrapRedirect(res) {
  if (!res || !res.redirected) return res;
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: res.headers
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[ServiceWorker] Caching clean assets (v30)');
      await Promise.allSettled(
        ASSETS_TO_CACHE.map(async (url) => {
          try {
            const res = await fetch(url, { cache: 'reload' });
            if (res && res.ok) {
              await cache.put(url, unwrapRedirect(res).clone());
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
  if (event.request.headers.has('range') || /\.mp3(\?|$)/i.test(event.request.url)) return;
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Permintaan Navigasi Halaman: serasi dengan Cloudflare Pages (/infografik) & pelayan tempatan (/infografik.html)
  if (event.request.mode === 'navigate') {
    const isInfografik = url.pathname.includes('infografik');
    const primaryKey = isInfografik ? './infografik.html' : './';
    const altKey = isInfografik ? './infografik' : './index.html';

    event.respondWith(
      (async () => {
        const cached = (await caches.match(primaryKey)) || (await caches.match(altKey));
        if (cached) return cached;
        for (const candidate of [primaryKey, altKey]) {
          try {
            const res = await fetch(candidate);
            if (res && res.ok) {
              const cleanRes = unwrapRedirect(res);
              const cache = await caches.open(CACHE_NAME);
              cache.put(primaryKey, cleanRes.clone());
              return cleanRes;
            }
          } catch {}
        }
        return (await caches.match('./')) || Response.error();
      })()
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
