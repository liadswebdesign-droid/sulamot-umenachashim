/* The offline copy of the game. __FILES__ and __VERSION__ are filled in at build time (vite.config.js).
   The origin also serves other apps: only caches named rd-app-* are ever opened or deleted here. */
const PREFIX = 'rd-app-';
const CACHE = PREFIX + '__VERSION__';
const FILES = __FILES__;
const isArt = (f) => f.startsWith('art/');

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.filter((f) => !isArt(f)).map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// The pictures come later, when the page asks for them (lib/worker.js); one that fails is simply drawn instead.
self.addEventListener('message', (e) => {
  if (e.data !== 'art') return;
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    for (const f of FILES.filter(isArt)) if (!await c.match(f)) await c.add(new Request(f, { cache: 'no-cache' })).catch(() => {});
  }));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? new Request(self.registration.scope + 'index.html') : request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((hit) => hit || fetch(request)));
});
