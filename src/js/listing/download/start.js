// ============================================================
// listing/download/start.js
// Starts the download when you click Download zip.
// ============================================================

// Without a service worker the zip is built in memory, so it can't be bigger than this.
export const MAX_MEMORY_ZIP_BYTES = 2 * 1024 * 1024 * 1024;

// ------------------------------------------------------------
// Downloading
// ------------------------------------------------------------

// Every file in a folder, with its path in the zip.
export function listFiles(folder, prefix = []) {
  const files = [];
  for (const node of folder.children) {
    if (node.children) files.push(...listFiles(node, [...prefix, node.name]));
    else files.push({ node, path: [...prefix, node.name] });
  }
  return files;
}

// Returns 'browser' or 'memory', depending on who makes the zip.
export async function downloadZip(base, entries, { fileName }) {
  const absolute = entries.map((entry) => ({ ...entry, url: new URL(entry.url, location.origin).href }));

  const worker = await downloadWorker(base);
  if (worker) {
    const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await send(worker, { type: 'zip', id, entries: absolute, fileName });
    startDownload(`${base}_capsa/download/${id}/${encodeURIComponent(fileName)}`);
    return 'browser';
  }

  const total = absolute.reduce((sum, entry) => sum + entry.size, 0);
  if (total > MAX_MEMORY_ZIP_BYTES) {
    throw new Error('Over 2 GB. This browser can only zip up to 2 GB here. Try Chrome, Edge or Firefox on https.');
  }
  const { CapsaZip } = await loadCore(base);
  const blob = await new Response(CapsaZip.stream(absolute)).blob();
  saveBlob(blob, fileName);
  return 'memory';
}

// Downloads a link instead of opening it.
export function saveUrl(url, fileName) {
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
}

function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  saveUrl(url, fileName);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ------------------------------------------------------------
// Service worker
// ------------------------------------------------------------

// The service worker only looks after _capsa/, so it never gets between you and your files.
let workerPromise = null;
function downloadWorker(base) {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return Promise.resolve(null);
  workerPromise ??= (async () => {
    try {
      const registration = await navigator.serviceWorker.register(`${base}_capsa/sw.js`, { scope: `${base}_capsa/` });
      return await activeWorker(registration);
    } catch {
      return null;
    }
  })();
  return workerPromise;
}

function activeWorker(registration) {
  if (registration.active) return Promise.resolve(registration.active);
  const pending = registration.installing || registration.waiting;
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(registration.active || null), 5000);
    pending?.addEventListener('statechange', () => {
      if (pending.state === 'activated') {
        clearTimeout(timer);
        resolve(pending);
      }
    });
  });
}

// Waits until the worker has the job, so the download request can't arrive first.
function send(worker, message) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => reject(new Error("The download helper didn't answer. Reload and try again.")), 5000);
    channel.port1.onmessage = () => {
      clearTimeout(timer);
      resolve();
    };
    worker.postMessage(message, [channel.port2]);
  });
}

// A hidden frame starts the download, so the page stays open.
function startDownload(url) {
  const frame = Object.assign(document.createElement('iframe'), { src: url, hidden: true });
  frame.setAttribute('aria-hidden', 'true');
  document.body.append(frame);
}

// ------------------------------------------------------------
// Without a service worker
// ------------------------------------------------------------

let corePromise = null;
function loadCore(base) {
  corePromise ??= new Promise((resolve, reject) => {
    if (window.CapsaZip) return resolve(window);
    const script = Object.assign(document.createElement('script'), { src: `${base}_capsa/js/listing/download/zip-writer.js` });
    script.onload = () => resolve(window);
    script.onerror = () => reject(new Error("Couldn't load the zip code."));
    document.head.append(script);
  });
  return corePromise;
}
