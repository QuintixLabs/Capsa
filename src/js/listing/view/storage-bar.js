// ============================================================
// listing/view/storage-bar.js
// The storage bar under the list.
// ============================================================

import { el } from '../../shared/dom.js';
import { formatBytes } from '../../shared/format.js';
import { uiIcon } from '../../shared/icons.js';

// Every host's limits, in one place.
const LIMITS_URL = 'https://github.com/QuintixLabs/Capsa#-best-place-to-host';

// Colors change as the site fills up: grey, then amber from 80%, red from 95%.
const HIGH = 0.8;
const FULL = 0.95;

let filledOnce = false;

// ------------------------------------------------------------
// Storage bar
// ------------------------------------------------------------

// counts: { totalSize, totalFiles, folderFiles, ownFolderFiles }
export function renderStorage(host, counts, base = '/') {
  if (!host) return null;
  const reading = measure(host, counts);
  const help = el('a', { class: 'storage-help', href: LIMITS_URL, target: '_blank', rel: 'noreferrer', 'aria-label': `Limits on ${host.name}`, title: `Limits on ${host.name}` },
    uiIcon(base, 'help'));

  // No total to fill toward (Vercel): just the per-file limit, no bar.
  if (!reading) {
    const text = host.maxFileSize ? `${roundBytes(host.maxFileSize)} per file on ${host.name}` : `No limit on ${host.name}`;
    return el('div', { class: 'storage' },
      el('div', { class: 'storage-head' }, el('span', { class: 'storage-text' }, text), help));
  }

  const fill = el('span', { class: 'storage-fill' });
  const amount = el('span', { class: 'storage-amount' });
  const bar = el('div', { class: 'storage-bar', role: 'meter', 'aria-label': `Space used of the ${host.name} limit`, 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  // The host's per-file limit sits on the same line, since a bigger file is refused.
  const perFile = host.maxFileSize ? el('span', { class: 'storage-per-file' }, ` · ${roundBytes(host.maxFileSize)} per file`) : null;
  const node = el('div', { class: 'storage' },
    el('div', { class: 'storage-head' }, el('span', { class: 'storage-text' }, amount, perFile, ` on ${host.name}`), help),
    bar);
  node.capsaStorage = { host, fill, amount, bar };

  label(node, reading);
  if (filledOnce) {
    fill.style.clipPath = clipFor(reading.used);
    return node;
  }
  filledOnce = true;

  // A few pixels can't slide smoothly (it steps pixel by pixel), so small amounts fade in.
  const slide = shown(reading.used) >= 0.06;
  fill.style.clipPath = clipFor(slide ? 0 : reading.used);
  fill.classList.add(slide ? 'is-sliding' : 'is-fading');
  // Starts once the list is drawn, so it stays smooth.
  const start = () => {
    void fill.getBoundingClientRect();
    fill.style.clipPath = clipFor(reading.used);
    fill.classList.add('is-shown');
  };
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 300 });
  else setTimeout(start, 120);
  return node;
}

export function updateStorage(node, counts) {
  const { host, fill } = node.capsaStorage;
  const reading = measure(host, counts);
  fill.classList.remove('is-fading');
  fill.classList.add('is-sliding', 'is-shown');
  label(node, reading);
  fill.style.clipPath = clipFor(reading.used);
}

// ------------------------------------------------------------
// Numbers and text
// ------------------------------------------------------------

function measure(host, { totalSize = 0, totalFiles = 0, folderFiles = 0, ownFolderFiles = 0 } = {}) {
  const num = (value) => value.toLocaleString('en-US');
  if (host.maxSiteSize) {
    return { used: totalSize / host.maxSiteSize, text: `${formatBytes(totalSize)} of ${roundBytes(host.maxSiteSize)}` };
  }
  if (host.maxFiles) {
    // Capsa's own files (a page per folder, its css/js/icons) count toward the limit too.
    const count = totalFiles + (host.ownFiles || 0);
    return { used: count / host.maxFiles, text: `${num(count)} of ${num(host.maxFiles)} files` };
  }
  if (host.maxFolderFiles) {
    // Capsa's own files in this folder count too.
    const count = folderFiles + ownFolderFiles;
    return { used: count / host.maxFolderFiles, text: `${num(count)} of ${num(host.maxFolderFiles)} files in this folder` };
  }
  return null;
}

// 25 MiB -> "25 MB", 1 GiB -> "1 GB" (limits are round numbers, so no ".0").
function roundBytes(bytes) {
  return formatBytes(bytes).replace(/\.0 /, ' ');
}

function label(node, { used, text }) {
  const { host, amount, bar } = node.capsaStorage;
  amount.textContent = text;
  node.title = `${Math.round(used * 1000) / 10}% of the ${host.name} limit`;
  node.classList.toggle('is-high', used >= HIGH && used < FULL);
  node.classList.toggle('is-full', used >= FULL);
  bar.setAttribute('aria-valuenow', String(Math.round(used * 100)));
}

// At least a sliver, so a nearly empty bar still reads as a bar.
const shown = (used) => Math.min(1, Math.max(used, 0.02));

// The fill is revealed with a clip, so its rounded end stays round while it grows.
const clipFor = (used) => `inset(0 ${((1 - shown(used)) * 100).toFixed(2)}% 0 0 round 999px)`;
