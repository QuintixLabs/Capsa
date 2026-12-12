// ============================================================
// scripts/build/styles.mjs
// Joins all the CSS into one file.
// ============================================================

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { SRC_DIR, toPosix } from '../shared/paths.mjs';

// The order matters: when two rules clash, the later one wins.
const ORDER = [
  'core/theme.css',
  'core/base.css',
  'listing/view/path.css',
  'listing/search/box.css',
  'listing/search/toolbar.css',
  'listing/view/table.css',
  'listing/view/storage-bar.css',
  'listing/view/selection-bar.css',
  'windows/windows.css',
  'windows/preview.css',
  'page/page.css',
  'page/toast.css'
];
const DEV_ONLY = ['dev/dev.css'];

export async function joinStyles({ dev }) {
  const dir = path.join(SRC_DIR, 'css');
  const found = (await fs.readdir(dir, { recursive: true })).map(toPosix).filter((file) => file.endsWith('.css'));
  const forgotten = found.filter((file) => ![...ORDER, ...DEV_ONLY].includes(file));
  if (forgotten.length) throw new Error(`Add this to the list in scripts/build/styles.mjs: ${forgotten.join(', ')}`);

  const files = dev ? [...ORDER, ...DEV_ONLY] : ORDER;
  const parts = await Promise.all(files.map((file) => fs.readFile(path.join(dir, file), 'utf8')));
  return parts.join('\n');
}
