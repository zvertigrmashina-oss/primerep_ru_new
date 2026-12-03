// Простой статический сервер для прототипов: node prototypes/serve.mjs <папка> <порт>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, process.argv[2] || 'statue');
const port = Number(process.env.PORT || process.argv[3] || 8090);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

const handler = (req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Служебное (только прототип): сохранить WebP, закодированный браузером, в home/img/
  if (req.method === 'POST' && url.startsWith('/__save/')) {
    const name = path.basename(url);
    if (!/^[a-z0-9-]+\.webp$/.test(name)) { res.writeHead(400).end('bad name'); return; }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => { fs.writeFileSync(path.join(root, 'home', 'img', name), Buffer.concat(chunks)); res.writeHead(200).end('saved ' + name); });
    return;
  }
  if (url === '/' && !fs.existsSync(path.join(root, 'index.html'))) { res.writeHead(302, { Location: '/home/' }).end(); return; }
  let file = path.join(root, url);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) {
      // для страниц (не файлов) — свёрстанная страница 404 с правильным статусом
      const page404 = path.join(root, '404', 'index.html');
      if (!path.extname(url) && fs.existsSync(page404)) { res.writeHead(404, { 'Content-Type': types['.html'], 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(page404)); return; }
      res.writeHead(404).end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
};
// localhost в браузере может резолвиться и в IPv4, и в IPv6 — слушаем оба, но только локально
http.createServer(handler).listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://localhost:${port}`));
http.createServer(handler).listen(port, '::1').on('error', () => {});
