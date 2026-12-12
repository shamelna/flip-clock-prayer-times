// Minimal offline-shell service worker for the Tablet Remote PWA.
const CACHE = 'remote-v6';
const ASSETS = ['/remote.html', '/manifest-remote.json', '/icon-remote.svg',
  '/icon-remote-192.png', '/icon-remote-512.png',
  '/icon-remote-maskable-192.png', '/icon-remote-maskable-512.png',
  '/apple-touch-icon.png', '/apple-touch-icon-120x120.png',
  '/apple-touch-icon-152x152.png', '/apple-touch-icon-180x180.png',
  '/apple-touch-icon-remote.png', '/favicon-remote.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Only handle the remote.html shell — every other page on this origin (e.g.
// dashboard.html) MUST fall through to the network, or a failed caches.match
// makes respondWith throw and kills navigation for the whole scope.
const SHELL = new Set(ASSETS);
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (!SHELL.has(u.pathname)) return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      })
      .catch(() => caches.match(e.request).then(m => m || Response.error()))
  );
});
