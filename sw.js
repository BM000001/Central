const cacheName = 'central-editorial-v6';
const core = [
  './index.html', './icon.svg', './icon-192.png', './icon-512.png',
  './manifest.webmanifest', './src/style.css', './src/app.mjs', './src/dom.mjs',
  './src/state.mjs', './src/planner.mjs', './src/learning.mjs', './src/content.mjs',
  './src/personal.mjs', './src/editorial.mjs', './data/season.mjs', './data/catalog.mjs',
  './data/dossiers.mjs', './data/publications.mjs', './data/english.mjs', './data/cpor.mjs',
  './data/legacy.mjs', './data/experiences.mjs', './data/bible.mjs',
  './editorial/index.json', './editorial/resources.json', './editorial/exam.json',
  './editorial/files/base/07/assets/M07-cortes.svg',
  './editorial/files/base/02/assets/E01-introducao.svg',
  './editorial/files/base/03/assets/A05-bioimpressao.svg',
  './editorial/files/base/07/assets/B07-manchester.jpg',
  './editorial/files/base/07/assets/F02-teclado.svg',
  './editorial/files/complementos/assets/H01-Frans-Post.jpg',
  './editorial/prototype/conjuntos.webp', './editorial/prototype/ingles-londres.webp',
  './editorial/prototype/gravura.webp'
];
const scope = new URL(self.registration.scope);
const urls = new Set(core.map(path => new URL(path, scope).pathname));
const editorial = new URL('./editorial/', scope).pathname;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // Access can respond with a login page after expiration. Never treat it as a cached shell.
    await Promise.all(core.map(async path => {
      const response = await fetch(path, {cache:'reload', redirect:'error'});
      if (!response.ok || (path.endsWith('.json') && !response.headers.get('content-type')?.includes('application/json'))) {
        throw new Error('Shell fetch failed');
      }
      await cache.put(path, response);
    }));
    await self.skipWaiting();
  })());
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
  if (request.method !== 'GET' || target.origin !== self.location.origin || request.headers.has('range')) return;
  const index = new URL('./index.html', scope);
  const isShell = request.mode === 'navigate' && [scope.pathname, index.pathname].includes(target.pathname);
  const isEditorial = target.pathname.startsWith(editorial);
  if (!isShell && !isEditorial && !urls.has(target.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = isShell ? index.href : request;
    const saved = await cache.match(key);
    if (saved && !isShell) return saved;
    try {
      const response = await fetch(request);
      const finalURL = new URL(response.url || request.url);
      const pinned = finalURL.origin === 'https://cdn.jsdelivr.net' &&
        /^\/gh\/BM000001\/Central@[a-f0-9]{40}\/editorial\//.test(finalURL.pathname);
      const expected = target.pathname.endsWith('.json') ? 'application/json' : null;
      const validType = !expected || response.headers.get('content-type')?.includes(expected);
      if (response.ok && isEditorial && validType && (!response.redirected || pinned)) {
        await cache.put(key, response.clone()).catch(() => {});
      }
      return saved && isShell && response.status >= 500 ? saved : response;
    } catch (error) {
      if (saved) return saved;
      throw error;
    }
  })());
});
