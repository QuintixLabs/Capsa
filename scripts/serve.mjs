#!/usr/bin/env node
// ============================================================
// scripts/serve.mjs
// Serves dist/ on your computer, like a real host would.
// ============================================================

import { createServer } from 'node:http';
import { createReadStream, promises as fs } from 'node:fs';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { DIST_DIR } from './shared/paths.mjs';
import { loadConfig } from './shared/config.mjs';
import { bold, cyan } from './shared/log.mjs';

const PORT = Number(process.env.PORT) || 4173;
// Only this computer can open it. --lan lets others on your network in, like your phone.
const LAN = process.argv.includes('--lan');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.avif': 'image/avif', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.flac': 'audio/flac', '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf', '.zip': 'application/zip', '.woff2': 'font/woff2', '.mjs': 'text/javascript; charset=utf-8'
};

const { base } = await loadConfig();

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    // `npm run dev` only: open tabs wait here and reload after each new build (scripts/dev.mjs).
    if (url.pathname === `${base}__capsa/reload` && globalThis.capsaDev) return listenForReloads(req, res);
    let pathname = decodeURIComponent(url.pathname);
    if (!pathname.startsWith(base)) return send(res, 404, 'Not found');
    pathname = pathname.slice(base.length);

    const filePath = path.join(DIST_DIR, pathname);
    if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) return send(res, 403, 'Forbidden');

    const stats = await stat(filePath);
    if (stats?.isFile()) return serveFile(req, res, filePath, stats);
    if (stats?.isDirectory()) {
      // Like real hosts: /photos becomes /photos/, then the folder's index.html is served.
      if (!url.pathname.endsWith('/')) {
        res.writeHead(308, { Location: `${url.pathname}/${url.search}` });
        return res.end();
      }
      const folderIndex = path.join(filePath, 'index.html');
      const indexStats = await stat(folderIndex);
      if (indexStats?.isFile()) return serveFile(req, res, folderIndex, indexStats);
    }

    const notFound = path.join(DIST_DIR, '404.html');
    return serveFile(req, res, notFound, await fs.stat(notFound), 404);
  } catch (err) {
    send(res, 500, err.message);
  }
}).listen(PORT, LAN ? undefined : 'localhost', () => {
  console.log(`\n  ${bold('Capsa preview:')} ${cyan(`http://localhost:${PORT}${base}`)}`);
  for (const ip of LAN ? networkAddresses() : []) console.log(`  ${bold('On your network:')} ${cyan(`http://${ip}:${PORT}${base}`)}`);
  console.log('');
});

// Range support so videos can be skipped through, like on a real host.
function serveFile(req, res, filePath, stats, status = 200) {
  const type = TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };

  if (status === 200 && range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : stats.size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : stats.size - 1;
    start = Math.max(0, start);
    end = Math.min(end, stats.size - 1);
    if (start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${stats.size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stats.size}`, 'Content-Length': end - start + 1 });
    return createReadStream(filePath, { start, end }).pipe(res);
  }

  res.writeHead(status, { ...headers, 'Content-Length': stats.size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(filePath).pipe(res);
}

function listenForReloads(req, res) {
  const { tabs } = globalThis.capsaDev;
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.write(': connected\n\n');
  tabs.add(res);
  req.on('close', () => tabs.delete(res));
}

function networkAddresses() {
  return Object.values(networkInterfaces()).flat().filter((net) => net.family === 'IPv4' && !net.internal).map((net) => net.address);
}

async function stat(p) {
  try {
    return await fs.stat(p);
  } catch {
    return null;
  }
}

function send(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}
