// const CACHE_NAME = "rural-banking-pwa-v2";
// const ASSETS = [
//     "./index.html",
//     "./dashboard.html",
//     "./scanner.html",
//     "./app.js",
//     "https://unpkg.com/html5-qrcode" // Caches the QR scanner library for offline use
// ];

// self.addEventListener("install", (event) => {
//     event.waitUntil(
//         caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
//     );
// });

// self.addEventListener("fetch", (event) => {
//     event.respondWith(
//         caches.match(event.request).then((response) => response || fetch(event.request))
//     );
// });
const CACHE_NAME = 'rural-bank-v2';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/signup.html',
  '/dashboard.html',
  '/payment.html',
  '/scanner.html',
  '/history.html',
  '/admin.html',
  '/styles.css',
  '/app.js',
  '/manifest.json'
];

// Install: pre-cache all core pages and scripts
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(STATIC_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

// Activate: remove old cache versions so updated app.js loads immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// Fetch: bypass cache for /api/ calls; serve cached assets + runtime-cache CDN libraries
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.pathname.startsWith('/api/')) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => {
          if (request.mode === 'navigate') {
            return caches.match('/index.html');
          }
        });
    })
  );
});