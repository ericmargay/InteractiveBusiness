// Serves the CONFIDENTIAL internal tool (dist-internal/) behind real HTTP Basic Auth.
//   npm run build:internal
//   INTERNAL_USER=… INTERNAL_PASS='a-long-passphrase' npm run serve:internal
// Binds to 127.0.0.1 by default (HOST / PORT env to override). Basic Auth sends credentials
// base64-encoded: expose it beyond localhost only behind HTTPS (reverse proxy / tunnel).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { timingSafeEqual, createHash } from 'node:crypto';
import path from 'node:path';

const USER = process.env.INTERNAL_USER;
const PASS = process.env.INTERNAL_PASS;
const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number(process.env.PORT ?? 5190);
const ROOT = path.resolve(process.env.INTERNAL_DIST ?? 'dist-internal');

if (!USER || !PASS) {
  console.error('✖ Set INTERNAL_USER and INTERNAL_PASS environment variables. Refusing to start without authentication.');
  process.exit(1);
}
if (PASS.length < 12) {
  console.error('✖ INTERNAL_PASS must be at least 12 characters.');
  process.exit(1);
}
try {
  await stat(path.join(ROOT, 'index.html'));
} catch {
  console.error(`✖ ${ROOT}/index.html not found. Run "npm run build:internal" first.`);
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

// Compare fixed-length digests so timingSafeEqual never throws on length mismatch.
const digest = (s) => createHash('sha256').update(s, 'utf8').digest();
const EXPECTED_USER = digest(USER);
const EXPECTED_PASS = digest(PASS);

function authorized(header) {
  if (!header || !header.startsWith('Basic ')) return false;
  let decoded;
  try {
    decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  } catch {
    return false;
  }
  const i = decoded.indexOf(':');
  if (i < 0) return false;
  const okUser = timingSafeEqual(digest(decoded.slice(0, i)), EXPECTED_USER);
  const okPass = timingSafeEqual(digest(decoded.slice(i + 1)), EXPECTED_PASS);
  return okUser && okPass;
}

const baseHeaders = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};

const server = createServer(async (req, res) => {
  if (!authorized(req.headers.authorization)) {
    res.writeHead(401, { ...baseHeaders, 'WWW-Authenticate': 'Basic realm="Herramienta interna", charset="UTF-8"', 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Autenticación requerida.');
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...baseHeaders, Allow: 'GET, HEAD' });
    res.end();
    return;
  }
  let p;
  try {
    p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  } catch {
    res.writeHead(400, baseHeaders);
    res.end();
    return;
  }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.resolve(ROOT, '.' + p);
  // Path traversal guard + no directory listing.
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    res.writeHead(403, baseHeaders);
    res.end();
    return;
  }
  try {
    const s = await stat(file);
    if (!s.isFile()) throw new Error('not a file');
    const body = await readFile(file);
    res.writeHead(200, { ...baseHeaders, 'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado.');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Herramienta interna (CONFIDENCIAL) en http://${HOST}:${PORT}/ — autenticación básica activa.`);
  if (HOST !== '127.0.0.1' && HOST !== 'localhost') console.warn('⚠ Expuesta fuera de localhost: use HTTPS delante (proxy inverso o túnel).');
});
