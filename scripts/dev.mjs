// Local preview: rebuilds on change, serves dist/ and reloads the browser.
// Drafts (draft: true) are visible here, never in `npm run build`.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 4321;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.xml': 'application/xml', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon',
};

const clients = new Set();

// Each build runs in a fresh process so edits to build.mjs are picked up too.
// Builds never overlap: a change during a build queues one more build.
let building = false;
let pending = false;
function rebuild() {
  if (building) { pending = true; return Promise.resolve(); }
  building = true;
  return new Promise((resolve) => {
    execFile(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs'), '--dev'], (err, stdout, stderr) => {
      if (err) console.error(stderr || err.message);
      else {
        console.log(`[${new Date().toLocaleTimeString()}] ${stdout.trim()}`);
        for (const res of clients) res.write('data: reload\n\n');
      }
      building = false;
      if (pending) { pending = false; rebuild(); }
      resolve();
    });
  });
}

await rebuild();

let timer;
for (const dir of ['posts', 'src', 'public', 'scripts']) {
  fs.watch(path.join(ROOT, dir), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 80);
  });
}
fs.watch(path.join(ROOT, 'site.config.json'), () => { clearTimeout(timer); timer = setTimeout(rebuild, 80); });

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  let file = path.join(DIST, decodeURIComponent(url.pathname));
  if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  let status = 200;
  if (!fs.existsSync(file)) { file = path.join(DIST, '404.html'); status = 404; }
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`→ http://localhost:${PORT}`));
