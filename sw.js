const cacheName = 'central-editorial-v7';
const core = [
  './index.html', './icon.svg', './icon-192.png', './icon-512.png',
  './manifest.webmanifest', './src/style.css', './src/app.mjs', './src/dom.mjs',
  './src/state.mjs', './src/planner.mjs', './src/learning.mjs', './src/content.mjs',
  './src/personal.mjs', './src/editorial.mjs', './data/season.mjs', './data/catalog.mjs',
  './src/learning-schema.mjs', './src/learning-components.mjs', './src/learning-models.mjs', './src/learning-exercises.mjs',
  './data/dossiers.mjs', './data/publications.mjs', './data/english.mjs', './data/cpor.mjs',
  './data/legacy.mjs', './data/experiences.mjs', './data/bible.mjs',
  './editorial/index.json', './editorial/learning/index.json', './editorial/library/index.json', './editorial/resources.json', './editorial/exam.json',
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
const rangeMedia = /\.(?:mp4|wav|mp3|m4a|ogg|webm|pdf)$/i;
const offlineFormat = /\.(?:jpe?g|png|webp|svg|gif|mp4|wav|mp3|m4a|ogg|webm|pdf|html)$/i;

function isEditorialResponse(response, url) {
  const finalURL = new URL(response.url || url);
  const pinned = finalURL.origin === 'https://cdn.jsdelivr.net' &&
    /^\/gh\/BM000001\/Central@[a-f0-9]{40}\/editorial\//.test(finalURL.pathname);
  const type = response.headers.get('content-type') || '';
  const pathname = new URL(url).pathname;
  const validType = pathname.endsWith('.json') ? type.includes('application/json')
    : pathname.endsWith('.html') ? type.includes('text/html')
      : !type.includes('text/html') && !type.includes('application/json');
  return response.ok && response.status === 200 && validType && (!response.redirected || pinned);
}

async function partialResponse(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return null;
  const blob = await response.blob();
  const first = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const last = match[1] && match[2] ? Math.min(blob.size - 1, Number(match[2])) : blob.size - 1;
  if (first > last || first >= blob.size) {
    return new Response(null, {status:416,headers:{'Content-Range':'bytes */' + blob.size}});
  }
  return new Response(blob.slice(first, last + 1), {status:206,headers:{
    'Content-Type':response.headers.get('content-type') || 'application/octet-stream',
    'Content-Length':String(last - first + 1),
    'Content-Range':`bytes ${first}-${last}/${blob.size}`,
    'Accept-Ranges':'bytes'
  }});
}

self.addEventListener('message', event => {
  const port = event.ports[0];
  const paths = event.data?.paths;
  if (!port || event.data?.type !== 'central-cache-assets' || !Array.isArray(paths) || paths.length > 128) return;
  event.waitUntil((async () => {
    let saved = 0;
    const cache = await caches.open(cacheName);
    for (const value of new Set(paths)) {
      if (typeof value !== 'string') continue;
      let url;
      try { url = new URL(value, scope); } catch { continue; }
      if (url.origin !== scope.origin || !url.pathname.startsWith(editorial + 'files/') ||
          !offlineFormat.test(url.pathname) || url.hash || url.search) continue;
      try {
        if (!await cache.match(url.href)) {
          const response = await fetch(url.href);
          if (!isEditorialResponse(response, url.href)) continue;
          await cache.put(url.href, response);
        }
        saved++;
      } catch { /* Keep the successfully downloaded files. */ }
    }
    port.postMessage({saved,total:new Set(paths).size});
  })());
});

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
  if (request.method !== 'GET' || target.origin !== self.location.origin) return;
  const range = request.headers.get('range');
  if (range) {
    if (target.pathname.startsWith(editorial + 'files/') && rangeMedia.test(target.pathname)) {
      event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        const saved = await cache.match(request.url);
        return saved && await partialResponse(saved, range) || fetch(request);
      })());
    }
    return;
  }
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
      if (isEditorial && isEditorialResponse(response, request.url)) {
        await cache.put(key, response.clone()).catch(() => {});
      }
      return saved && isShell && response.status >= 500 ? saved : response;
    } catch (error) {
      if (saved) return saved;
      throw error;
    }
  })());
});
