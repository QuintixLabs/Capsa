// ============================================================
// scripts/build/scan.mjs
// Reads your files folder into one list.
// ============================================================

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathKey } from '../shared/paths.mjs';

// Host config files can live in files/ and get deployed, but never show up in the listing.
const UNLISTED = new Set(['_headers', '_redirects']);

export function isIgnored(name) {
  return name.startsWith('.');
}

export function isListed(name) {
  return !isIgnored(name) && !UNLISTED.has(name);
}

// A folder's size is everything inside it, its date is the newest file.
export async function scanDirectory(dir, { modifiedTimes = new Map(), onFile, onLink } = {}) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const children = [];
  let size = 0;
  let modified = 0;

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isSymbolicLink() && !isIgnored(entry.name)) onLink?.(fullPath);
    if (!isListed(entry.name)) continue;

    let node;
    if (entry.isDirectory()) {
      node = await scanDirectory(fullPath, { modifiedTimes, onFile, onLink });
    } else if (entry.isFile()) {
      const stats = await fs.stat(fullPath);
      const time = modifiedTimes.get(pathKey(fullPath)) ?? stats.mtimeMs;
      node = { name: entry.name, size: stats.size, modified: Math.round(time) };
      onFile?.(fullPath, node);
    } else {
      continue; // symlinks, sockets and so on
    }

    children.push(node);
    size += node.size;
    modified = Math.max(modified, node.modified);
  }

  children.sort(compareNodes);
  return { name: path.basename(dir), size, modified, children };
}

function compareNodes(a, b) {
  const aDir = Boolean(a.children);
  const bDir = Boolean(b.children);
  if (aDir !== bDir) return aDir ? -1 : 1;
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
}
