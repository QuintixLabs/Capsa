// ============================================================
// listing/download/background.js
// Makes the zip in the background, while the browser downloads it.
// ============================================================

// The build puts this file at _capsa/sw.js, so the path starts there.
importScripts('js/listing/download/zip-writer.js');

const jobs = new Map(); // id -> { entries, fileName }

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('message', (event) => {
  const { type, id, entries, fileName } = event.data || {};
  if (type !== 'zip') return;
  jobs.set(id, { entries, fileName });
  setTimeout(() => jobs.delete(id), 60_000); // never started? forget it
  event.ports[0]?.postMessage('ready');
});

self.addEventListener('fetch', (event) => {
  const match = new URL(event.request.url).pathname.match(/\/download\/([\w-]+)\/[^/]+$/);
  const job = match && jobs.get(match[1]);
  if (!job) return;
  jobs.delete(match[1]);

  event.respondWith(new Response(self.CapsaZip.stream(job.entries), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Length': String(self.CapsaZip.size(job.entries)),
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(job.fileName)}`
    }
  }));
});
