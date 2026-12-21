/* Canny Chats app: offline support. Pages come from the network first; the saved copy is used only when offline.
   Only this site's own files are cached. Logins, lessons data and forms (Firebase) always go to the network. */
const VERSION = 'cc-v5';
const CORE = ['/', '/offline/', '/assets/css/site.css?v=15', '/assets/js/site.js?v=4',
  '/assets/fonts/vazirmatn.woff2', '/assets/brand/canny-chats-logo-light.svg', '/assets/brand/canny-chats-logo.svg',
  '/assets/app/icon-192.png', '/favicon.svg'];
const NO_CACHE = ['/admin/', '/learn/', '/fa/learn/', '/en/learn/'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    const keep = !NO_CACHE.some(p => url.pathname.startsWith(p));
    e.respondWith(fetch(req).then(res => {
      if (keep && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(async () => (keep && await caches.match(req, { ignoreSearch: true })) || caches.match('/offline/')));
    return;
  }
  if (/\.(css|js|woff2|svg|png|jpg|webp)$/.test(url.pathname) && !url.pathname.startsWith('/assets/js/admin')) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; });
      return hit || net;
    }));
  }
});
