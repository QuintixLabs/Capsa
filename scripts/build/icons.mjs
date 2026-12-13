// ============================================================
// scripts/build/icons.mjs
// Reads the icons, so they can go inside the page.
// ============================================================

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { SRC_DIR, toPosix } from '../shared/paths.mjs';

// Names look like general/folder. A new .svg in src/assets/icons/ is added by itself.
export async function readIcons() {
  const dir = path.join(SRC_DIR, 'assets', 'icons');
  const files = (await fs.readdir(dir, { recursive: true })).map(toPosix).filter((file) => file.endsWith('.svg')).sort();
  return Object.fromEntries(await Promise.all(files.map(async (file) => {
    const svg = await fs.readFile(path.join(dir, file), 'utf8');
    return [file.slice(0, -'.svg'.length), tidy(svg)];
  })));
}

// Only the drawing: what's before <svg> and the spaces between tags can go.
function tidy(svg) {
  return svg.slice(svg.indexOf('<svg')).replace(/>\s+</g, '><').replace('<svg ', '<svg aria-hidden="true" ').trim();
}
