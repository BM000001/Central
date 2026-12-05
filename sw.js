const cacheName = 'central-season-1-r7';
const core = [
  './', './index.html', './icon.svg', './icon-192.png', './icon-512.png',
  './manifest.webmanifest', './src/style.css', './src/app.mjs', './src/dom.mjs',
  './src/state.mjs', './src/planner.mjs', './src/learning.mjs', './src/content.mjs',
  './src/personal.mjs', './data/season.mjs', './data/catalog.mjs', './data/dossiers.mjs',
  './data/publications.mjs', './data/english.mjs', './data/cpor.mjs', './data/legacy.mjs',
  './data/experiences.mjs', './data/bible.mjs'
];
const urls = new Set(core.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(core)));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('central-') && key !== cacheName)
      .map(key => caches.delete(key)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch', event => {
  const {request} = event;
  const target = new URL(request.url);
  if (request.method !== 'GET' || target.origin !== self.location.origin) return;
  const root = new URL('./', self.registration.scope);
  const index = new URL('./index.html', self.registration.scope);
  const isShell = request.mode === 'navigate' && [root.pathname, index.pathname].includes(target.pathname);
  if (isShell) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match('./index.html').then(hit => hit || fetch(request))));
  } else if (urls.has(request.url)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(request).then(hit => hit || fetch(request))));
  }
});
