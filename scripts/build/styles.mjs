// ============================================================
// scripts/build/styles.mjs
// Joins all the CSS into one file.
// ============================================================

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { SRC_DIR, toPosix } from '../shared/paths.mjs';

// When two rules clash, the later one wins. So core/ comes first, because it has the basics.
// dev/ is only for npm run dev.
export async function joinStyles({ dev }) {
  const dir = path.join(SRC_DIR, 'css');
  const found = (await fs.readdir(dir, { recursive: true })).map(toPosix).filter((file) => file.endsWith('.css')).sort();
  const isIn = (folder) => (file) => file.startsWith(`${folder}/`);
  const files = [
    ...found.filter(isIn('core')),
    ...found.filter((file) => !isIn('core')(file) && !isIn('dev')(file)),
    ...(dev ? found.filter(isIn('dev')) : [])
  ];
  const parts = await Promise.all(files.map((file) => fs.readFile(path.join(dir, file), 'utf8')));
  return parts.join('\n');
}
