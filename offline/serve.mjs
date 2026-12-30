// Plays the game from this folder, without the internet and without installing anything: a very small web server that only this computer can reach.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn } from 'node:child_process';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OPEN = ['play', 'public'].map((d) => path.join(ROOT, d) + path.sep);
const TYPES = { html: 'text/html; charset=utf-8', md: 'text/plain; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg' };
if (!fs.existsSync(path.join(ROOT, 'play', 'index.html'))) { console.error('The folder "play" is missing. Make it with: npm install, then npm run build:play'); process.exit(1); }
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; } if (p === '/' || p === '/play') { res.writeHead(302, { location: '/play/' }).end(); return; } if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!OPEN.some((d) => f.startsWith(d))) { res.writeHead(404).end('Not here'); return; }
  fs.stat(f, (e, st) => { if (e || !st.isFile()) { res.writeHead(404).end('Not here'); return; } res.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-cache' }); if (req.method === 'HEAD') res.end(); else fs.createReadStream(f).on('error', () => res.destroy()).pipe(res); });
});
let port = +(process.env.PORT || 8123), tries = 0;
server.on('error', (e) => { if (e.code === 'EADDRINUSE' && ++tries < 20) server.listen(++port, '127.0.0.1'); else { console.error(e.message); process.exit(1); } });
server.on('listening', () => { const at = `http://localhost:${port}/play/`; console.log(`\n  Aetas Imperio is running at ${at}\n\n  Keep this window open while you play. Close it to stop.\n`); if (process.argv.includes('--quiet')) return; const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', at]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [at]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); });
server.listen(port, '127.0.0.1');
