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

const CACHE_NAME = "rural-bank-v2";

const ASSETS_TO_CACHE = [
    "/",
    "/index.html",
    "/signup.html",
    "/dashboard.html",
    "/payment.html",
    "/history.html",
    "/admin.html",
    "/styles.css",
    "/app.js",
    "/manifest.json",
    "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    "https://unpkg.com/html5-qrcode"
];

// Install Event: Download assets into offline cache
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log("Caching all application assets and CDN libraries...");
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// Activate Event: Cleanup stale caches
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.map((key) => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch Event: Serve cached files when offline, bypass API calls
self.addEventListener("fetch", (event) => {
    if (event.request.url.includes("/api/")) {
        return; // Let API network requests pass through to the fetch handler in app.js
    }

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            return cachedResponse || fetch(event.request);
        }).catch(() => {
            return caches.match("/index.html");
        })
    );
});