// ============================================================
// scripts/shared/paths.mjs
// Where everything is.
// ============================================================

import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Capsa's code. ROOT is the copy with the files and settings.
// They're only different while an auto update builds from a temporary folder.
export const CODE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ROOT = process.env.CAPSA_ROOT || CODE_DIR;
export const SRC_DIR = path.join(CODE_DIR, 'src');
export const DIST_DIR = process.env.CAPSA_DIST || path.join(ROOT, 'dist');
export const CONFIG_PATH = path.join(ROOT, 'capsa.config.json');

// Everything Capsa itself needs is served from here, so it never collides with your files.
export const APP_DIR = '_capsa';

// Same file on disk, same key, even if Windows hands us a different drive-letter case.
export function pathKey(p) {
  const resolved = path.resolve(p);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

export function toPosix(p) {
  return p.split(path.sep).join('/');
}
