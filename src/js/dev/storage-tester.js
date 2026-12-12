// ============================================================
// dev/storage-tester.js
// Dev tool: plays the storage bar filling up.
// ============================================================

import { renderStorage, updateStorage } from '../listing/view/storage-bar.js';

const STEPS = [0.02, 0.3, 0.6, 0.82, 0.96, 0.2];
const PRETEND_HOST = { name: 'Cloudflare', maxFiles: 20000, maxSiteSize: null };
let playing = false;

export function testStorageBar() {
  if (playing) return;
  let node = document.querySelector('.storage');
  if (node && !node.capsaStorage) { node.remove(); node = null; } // Vercel: a line with no bar
  if (!node) {
    const summary = document.querySelector('.listing-summary');
    if (!summary) return;
    node = renderStorage(PRETEND_HOST, { totalSize: 0, totalFiles: 0 });
    summary.append(node);
  }
  const { host } = node.capsaStorage;
  const totalsAt = (used) => host.maxSiteSize
    ? { totalSize: Math.round(used * host.maxSiteSize), totalFiles: 0 }
    : host.maxFiles
      ? { totalSize: 0, totalFiles: Math.round(used * host.maxFiles) - (host.ownFiles || 0) }
      : { folderFiles: Math.round(used * host.maxFolderFiles) - 1, ownFolderFiles: 1 };

  playing = true;
  STEPS.forEach((used, i) => setTimeout(() => {
    if (node.isConnected) updateStorage(node, totalsAt(used));
    if (i === STEPS.length - 1) playing = false;
  }, 300 + i * 1400));
}
