// ============================================================
// scripts/update/merge.mjs
// Adds what's new in Capsa and keeps what people changed.
// ============================================================

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// original: the release they started from, theirs: their copy, newest: the new release.
// Returns the files to write (null = delete), and the ones both sides changed.
export function mergeRelease({ original, theirs, newest, work }) {
  const files = new Map();
  const conflicts = [];

  for (const file of listFiles(original, newest)) {
    const [before, mine, after] = [original, theirs, newest].map((dir) => read(path.join(dir, file)));
    if (same(before, after) || same(mine, after)) continue; // nothing new, or they have it already
    if (same(mine, before)) {
      files.set(file, after && likeTheirs(after, mine));
      continue;
    }
    const merged = before && mine && after ? mergeLines({ before, mine, after, work }) : null;
    if (merged) files.set(file, likeTheirs(merged, mine));
    else conflicts.push(file);
  }

  files.set('package.json', mergePackage(theirs, newest));
  return { files, conflicts };
}

// Git does the hard part. It fails when both changed the same lines.
function mergeLines({ before, mine, after, work }) {
  if ([before, mine, after].some(isBinary)) return null;
  mkdirSync(work, { recursive: true });
  const names = Object.entries({ mine, before, after }).map(([name, content]) => {
    writeFileSync(path.join(work, name), toLf(content));
    return name;
  });
  const result = spawnSync('git', ['merge-file', '-p', '-q', ...names], { cwd: work, maxBuffer: 64 * 1024 * 1024 });
  return result.status === 0 ? result.stdout : null;
}

// Only Capsa's own parts, the rest stays theirs.
function mergePackage(theirs, newest) {
  const [mine, after] = [theirs, newest].map((dir) => JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')));
  const { version, engines, scripts } = after;
  return Buffer.from(`${JSON.stringify({ ...mine, version, engines, scripts: { ...mine.scripts, ...scripts } }, null, 2)}\n`);
}

// ------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------

// Files only they have are not in here, so an update never touches those.
function listFiles(...dirs) {
  const found = new Set();
  for (const dir of dirs) {
    for (const part of ['src', 'scripts']) {
      for (const name of readdirSync(path.join(dir, part), { recursive: true })) {
        const file = path.join(part, String(name));
        if (statSync(path.join(dir, file)).isFile()) found.add(file);
      }
    }
  }
  return found;
}

const read = (file) => (existsSync(file) && statSync(file).isFile() ? readFileSync(file) : null);
const isBinary = (content) => content.subarray(0, 8000).includes(0);
const toLf = (content) => (isBinary(content) ? content : Buffer.from(content.toString('utf8').replaceAll('\r\n', '\n')));

// Windows can save the same file with other line endings. That's not a change.
function same(a, b) {
  if (!a || !b) return a === b;
  return a.equals(b) || toLf(a).equals(toLf(b));
}

function likeTheirs(content, mine) {
  const windows = mine && !isBinary(mine) && mine.includes('\r\n');
  return windows && !isBinary(content) ? Buffer.from(toLf(content).toString('utf8').replaceAll('\n', '\r\n')) : content;
}
