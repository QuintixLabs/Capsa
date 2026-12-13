// ============================================================
// scripts/build/output.mjs
// Writes the finished site into dist/.
// ============================================================

import { promises as fs } from 'node:fs';
import path from 'node:path';

// pageFor makes the page for one folder.
export async function writeFolderPages(dir, folder, pageFor, out, segments = []) {
  let count = 1;
  const hasOwnIndex = folder.children.some((child) => !child.children && child.name === 'index.html');
  if (!hasOwnIndex) await put(path.join(dir, 'index.html'), pageFor(folder, segments), out);
  else await fs.mkdir(dir, { recursive: true });

  for (const child of folder.children) {
    if (child.children) count += await writeFolderPages(path.join(dir, child.name), child, pageFor, out, [...segments, child.name]);
  }
  return count;
}

// Skips files that did not change, and links, because those can point to private files.
export async function copyTree(src, dest, out, keep = () => true) {
  const stats = await fs.stat(src);
  if (stats.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    for (const entry of await fs.readdir(src, { withFileTypes: true })) {
      if (entry.isSymbolicLink() || !keep(entry.name)) continue;
      await copyTree(path.join(src, entry.name), path.join(dest, entry.name), out, keep);
    }
    return;
  }
  out.add(dest);
  const existing = await fs.stat(dest).catch(() => null);
  if (existing?.isFile() && existing.size === stats.size && existing.mtimeMs >= stats.mtimeMs) return;
  if (existing?.isDirectory()) await retry(() => fs.rm(dest, { recursive: true, force: true }));
  await retry(() => fs.copyFile(src, dest));
}

// Windows can lock a file for a moment, so try again.
async function retry(action, tries = 8) {
  for (let i = 1; ; i++) {
    try {
      return await action();
    } catch (err) {
      if (i >= tries || !['EBUSY', 'EPERM', 'EACCES', 'ENOTEMPTY'].includes(err.code)) throw err;
      await new Promise((resolve) => setTimeout(resolve, 60 * i));
    }
  }
}

// Writes a file Capsa makes (only if its content changed).
export async function put(file, content, out) {
  out.add(file);
  const existing = await fs.readFile(file, 'utf8').catch(() => null);
  if (existing === content) return;
  await fs.mkdir(path.dirname(file), { recursive: true });
  await retry(() => fs.writeFile(file, content));
}

// Deletes files in dist/ this build didn't make, and folders left empty.
export async function prune(dir, out) {
  let kept = 0;
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (await prune(full, out)) kept++;
      else await retry(() => fs.rm(full, { recursive: true, force: true }));
    } else if (out.has(full)) {
      kept++;
    } else {
      await retry(() => fs.rm(full, { force: true }));
    }
  }
  return kept > 0;
}
