const http = require('node:http');

// WebKit's setOffline() can reject navigation before the service worker runs.
// Cut the connection at a dedicated loopback origin to exercise SW fallback.
async function interruptibleOrigin(upstream) {
  const target = new URL(upstream);
  if (target.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(target.hostname)) {
    throw new Error('O teste de interrupção de rede requer uma origem HTTP de loopback.');
  }
  let connected = true;
  let denied = false;
  const server = http.createServer((request, response) => {
    if (!connected) {
      request.socket.destroy();
      return;
    }
    if (denied) {
      response.writeHead(403, {'content-type':'text/plain; charset=utf-8'});
      response.end('Sessão encerrada');
      return;
    }
    // Preserve the incoming path while keeping the upstream origin fixed.
    const path = new URL(request.url, target);
    const headers = {...request.headers, host:target.host};
    const remote = http.request(target, {method:request.method, headers, path:path.pathname + path.search}, source => {
      response.writeHead(source.statusCode, source.headers);
      source.pipe(response);
    });
    remote.on('error', () => response.destroy());
    request.pipe(remote);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    url:'http://127.0.0.1:' + server.address().port + '/',
    disconnect() { connected = false; server.closeAllConnections(); },
    reconnect() { connected = true; },
    deny() { denied = true; },
    close() { return new Promise(resolve => server.close(resolve)); }
  };
}

module.exports = {interruptibleOrigin};
