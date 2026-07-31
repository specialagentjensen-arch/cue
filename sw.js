// Cue service worker — instant cached responses with online revalidation.
// Bump CACHE_VERSION for releases that change the app shell.
const CACHE_VERSION = 'cue-v5';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css?v=5',
  './data.js?v=5',
  './app.js?v=5',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// Cache-first + background revalidation ("stale while revalidate").
// Repeat visits are immediate and offline-safe. An online check then refreshes
// the cached response so the next navigation receives changed files.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(request)
      || (request.mode === 'navigate' ? await cache.match('./index.html') : null);

    const update = fetch(request, { cache: 'no-cache' })
      .then((response) => {
        if (response.ok) {
          return cache.put(request, response.clone()).then(() => response);
        }
        return response;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(update);
      return cached;
    }

    return await update || await cache.match('./index.html');
  })());
});

// Test/build escape hatch. The UI exposes this under My record.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CLEAR_CACHES') return;
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('cue-')).map((key) => caches.delete(key))
      ))
      .then(() => event.ports[0]?.postMessage({ ok: true }))
  );
});
