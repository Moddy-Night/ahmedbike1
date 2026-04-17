const CACHE_NAME = 'veloflow-v9-2';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './icons/icon.png',
    './css/app.css',
    './js/config.js',
    './js/auth.js',
    './js/db.js',
    './js/state.js',
    './js/ui.js',
    './js/router.js',
    './js/app.js',
    './js/dashboard.js',
    './js/pos.js',
    './js/inventory.js',
    './js/workshop.js',
    './js/customers.js',
    './js/archive.js',
    './js/reports.js',
    './js/settings.js'
];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
    self.skipWaiting();
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (e) => {
    e.respondWith(
        caches.match(e.request).then((res) => {
            return res || fetch(e.request).then(fetchRes => {
                return caches.open(CACHE_NAME).then(cache => {
                    if (e.request.method === 'GET' && e.request.url.startsWith('http')) {
                        cache.put(e.request, fetchRes.clone());
                    }
                    return fetchRes;
                });
            });
        }).catch(() => {
            if (e.request.url.indexOf('.html') > -1) {
                return caches.match('./index.html');
            }
        })
    );
});
