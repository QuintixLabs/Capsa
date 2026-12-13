// ============================================================
// scripts/update/releases.mjs
// Finds and downloads Capsa's published releases.
// ============================================================

import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const REPO = 'https://github.com/QuintixLabs/Capsa';

// GitHub sends /releases/latest on to the newest published one. Drafts don't count.
export async function newestVersion() {
  const answer = await fetch(`${REPO}/releases/latest`, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(10_000) });
  const version = /\/tag\/v(\d+\.\d+\.\d+)$/.exec(answer.headers.get('location') ?? '')?.[1];
  if (!version) throw new Error('no published release found');
  return version;
}

// Above 0 when a is newer than b.
export function compareVersions(a, b) {
  const [x, y] = [a, b].map((version) => version.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

export const isBigStep = (from, to) => from.split('.')[0] !== to.split('.')[0];

export function downloadRelease(version, dir) {
  const git = (...args) => execFileSync('git', ['-c', 'core.autocrlf=false', ...args], {
    cwd: dir,
    stdio: 'pipe',
    timeout: 60_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } // never wait for a password
  });
  mkdirSync(dir, { recursive: true });
  try {
    git('init', '-q');
    git('fetch', '-q', '--depth', '1', `${REPO}.git`, `refs/tags/v${version}`);
    git('checkout', '-q', 'FETCH_HEAD', '--', 'src', 'scripts', 'package.json');
  } catch (err) {
    throw new Error(err.code === 'ENOENT' ? 'Git is not installed' : `couldn't download version ${version}`);
  }
  return path.resolve(dir);
}
