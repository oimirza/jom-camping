// App shell cache so the app opens with no signal at the campsite.
// Run ./bump.sh on every release: it raises VERSION here and the ?v= in index.html together.
const VERSION = 'jc-v37';
const V = '?v=' + VERSION.replace('jc-v', '');
const SHELL = ['./', './index.html', './styles.css' + V, './app.js' + V, './db.js' + V, './i18n.js' + V, './config.js' + V, './qrcode.js' + V,
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache, so the new shell is really new
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const own = u.origin === location.origin;
  const lib = (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'))
    || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!own && !lib) return;
  if (req.mode === 'navigate') {
    // network first for the page, cached copy when offline
    // no-cache: always ask the server (cheap if unchanged), so we never start from a stale page
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // stale-while-revalidate for scripts, styles, fonts, icons
  e.respondWith(caches.open(VERSION).then(async c => {
    // exact match: app.js?v=12 never gets an app.js of another release
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
