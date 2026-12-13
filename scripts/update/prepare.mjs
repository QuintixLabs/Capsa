// ============================================================
// scripts/update/prepare.mjs
// Puts an updated Capsa in a temporary folder and tries it.
// ============================================================

import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CODE_DIR, ROOT } from '../shared/paths.mjs';
import { colorsOn } from '../shared/log.mjs';
import { downloadRelease } from './releases.mjs';
import { mergeRelease } from './merge.mjs';

export const currentVersion = () => JSON.parse(readFileSync(path.join(CODE_DIR, 'package.json'), 'utf8')).version;

// Nothing in their copy changes here.
export function prepareUpdate(version) {
  const temp = mkdtempSync(path.join(tmpdir(), 'capsa-'));
  const clean = () => rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  try {
    const { files, conflicts } = mergeRelease({
      original: downloadRelease(currentVersion(), path.join(temp, 'original')),
      newest: downloadRelease(version, path.join(temp, 'newest')),
      theirs: CODE_DIR,
      work: path.join(temp, 'work')
    });
    const updated = path.join(temp, 'updated');
    for (const part of ['src', 'scripts', 'package.json']) {
      cpSync(path.join(CODE_DIR, part), path.join(updated, part), { recursive: true });
    }
    writeFiles(files, updated);
    return { updated, files, conflicts, temp, clean };
  } catch (err) {
    clean();
    throw err;
  }
}

export function writeFiles(files, dir) {
  for (const [file, content] of files) {
    const target = path.join(dir, file);
    if (content === null) {
      rmSync(target, { force: true });
      continue;
    }
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}

// Builds their site with the updated code. dist: where to put it, if not in dist/.
export function buildWith(updated, args, { dist } = {}) {
  const env = { ...process.env, CAPSA_ROOT: ROOT };
  if (dist) env.CAPSA_DIST = dist;
  if (colorsOn) env.FORCE_COLOR = '1';
  const result = spawnSync(process.execPath, [path.join(updated, 'scripts', 'build.mjs'), ...args, '--no-update'], { env, cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: result.status === 0, output: result.stdout ?? '', problem: result.stderr ?? '' };
}
