// Local preview: node dev-server.mjs  (reads .env)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { POST as handler } from './api/order.js';

const root = fileURLToPath(new URL('./public', import.meta.url));
if (existsSync('.env')) process.loadEnvFile('.env');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };

export const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/order') {
    const chunks = []; for await (const c of req) chunks.push(c);
    const out = await handler(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
    res.writeHead(out.status, Object.fromEntries(out.headers));
    return res.end(await out.text());
  }
  try {
    const path = join(root, normalize(url.pathname === '/' ? '/index.html' : url.pathname));
    const file = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' });
    res.end(file);
  } catch { res.writeHead(404).end('Not found'); }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(3000, () => console.log('http://localhost:3000'));
