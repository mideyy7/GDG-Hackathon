// Same routing the web dashboard's dev server does: /orchestrator/* -> orchestrator (prefix
// stripped), everything else -> gateway. Streams responses, so the live agent terminal (SSE) works.
const http = require('http');
const route = (url) => url.startsWith('/orchestrator/')
  ? { port: 3010, path: url.slice('/orchestrator'.length) }
  : { port: 3001, path: url };

http.createServer((req, res) => {
  const t = route(req.url);
  const up = http.request(
    { host: '127.0.0.1', port: t.port, path: t.path, method: req.method, headers: req.headers },
    (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }
  );
  up.on('error', (e) => { res.writeHead(502); res.end(String(e)); });
  req.pipe(up);
}).listen(3002, () => console.log('proxy on 3002'));
