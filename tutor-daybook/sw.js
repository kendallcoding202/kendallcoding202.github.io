/* Keeps the whole daybook on the phone so it opens with no internet.
 * Change VERSION whenever any file below changes, or phones keep the old one. */
const VERSION = 'daybook-1';
const FILES = ['./', 'app.css', 'app.js', 'practice.js', 'content.js', 'manifest.webmanifest',
  'fonts/andika-regular.woff2', 'fonts/andika-bold.woff2', 'fonts/macrons-regular.woff2', 'fonts/macrons-bold.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  // Other apps share this web address, so only clear this app's own old copies.
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('daybook-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(VERSION).then((c) => c.match(page ? './' : e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
