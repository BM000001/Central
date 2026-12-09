const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {gzipSync} = require('node:zlib');

const project = path.resolve(__dirname, '..');
const revision = execFileSync('git', ['rev-parse', 'HEAD'], {cwd:project,encoding:'utf8'}).trim();
const tracked = execFileSync('git', ['ls-tree', '-r', '--name-only', revision], {cwd:project,encoding:'utf8'}).trim().split('\n');
const shell = /^(?:index\.html|manifest\.webmanifest|sw\.js|icon(?:-192|-512)?\.(?:svg|png)|src\/[a-z-]+\.(?:mjs|css)|data\/[a-z-]+\.mjs|editorial\/(?:index|resources|exam|(?:learning|library)\/index)\.json|editorial\/files\/recursos\/[\w-]+\.html)$/;
const prototypeAssets = new Set([
  'editorial/files/base/07/assets/M07-cortes.svg',
  'editorial/files/base/02/assets/E01-introducao.svg',
  'editorial/files/base/03/assets/A05-bioimpressao.svg',
  'editorial/files/base/07/assets/B07-manchester.jpg',
  'editorial/files/base/07/assets/F02-teclado.svg',
  'editorial/files/complementos/assets/H01-Frans-Post.jpg',
  'editorial/prototype/conjuntos.webp', 'editorial/prototype/ingles-londres.webp',
  'editorial/prototype/gravura.webp'
]);
const types = {
  '.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8',
  '.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'
};
const embedded = {};
const redirected = [];
for (const file of tracked) {
  if (shell.test(file) || prototypeAssets.has(file)) {
    const bytes = fs.readFileSync(path.join(project, file));
    embedded['/' + file] = [types[path.extname(file)], gzipSync(bytes, {level:9}).toString('base64')];
  } else if (file.startsWith('editorial/')) {
    redirected.push('/' + file.split('/').map(encodeURIComponent).join('/'));
  }
}
const prefix = 'const revision = ' + JSON.stringify(revision) + ';\n' +
  'const embedded = ' + JSON.stringify(embedded) + ';\n' +
  'const redirected = new Set(' + JSON.stringify(redirected) + ');\n';
const worker = String.raw`
const legacy = /^\/assets\/publicacoes\/A\d\d-original\.pdf$/;
export default {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Método indisponível.', {status:405,headers:{Allow:'GET, HEAD'}});
    }
    const url = new URL(request.url);
    let pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    const headers = new Headers({
      'x-central-revision':revision,
      'x-content-type-options':'nosniff',
      'referrer-policy':'no-referrer',
      'x-robots-tag':'noindex, nofollow',
      'cache-control':'no-cache'
    });
    if (legacy.test(pathname)) pathname = '/editorial/files/lotes/11' + pathname.replace('/publicacoes','');
    if (redirected.has(pathname)) {
      headers.set('location', 'https://cdn.jsdelivr.net/gh/BM000001/Central@' + revision + pathname);
      return new Response(null, {status:302,headers});
    }
    if (!Object.hasOwn(embedded,pathname)) return new Response('Página não encontrada.',{status:404,headers});
    const [type, data] = embedded[pathname];
    headers.set('content-type', type);
    if (pathname.startsWith('/editorial/files/recursos/')) {
      headers.set('content-security-policy', "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; sandbox allow-scripts");
    }
    if (request.method === 'HEAD') return new Response(null,{headers});
    const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),{headers});
  }
};
`;
fs.writeFileSync(process.argv[2], prefix + worker);
console.log(JSON.stringify({revision, embedded:Object.keys(embedded).length,
  redirected:redirected.length, bytes:Buffer.byteLength(prefix + worker)}));
