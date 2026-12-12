// ============================================================
// scripts/build/git-times.mjs
// Gets each file's real "Last modified" date from git.
// ============================================================

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathKey, toPosix } from '../shared/paths.mjs';

// Files with changes you have not committed are left out.
export function gitModifiedTimes(dir) {
  const times = new Map();
  let shallow = false;

  try {
    const top = git(dir, ['rev-parse', '--show-toplevel']).trim();
    const scope = toPosix(path.relative(top, dir)) || '.';
    shallow = git(top, ['rev-parse', '--is-shallow-repository']).trim() === 'true';

    const log = git(top, ['-c', 'core.quotePath=false', 'log', '--format=@%ct', '--name-only', '--', scope]);
    let commitTime = 0;
    for (const line of log.split('\n')) {
      if (!line) continue;
      if (line.startsWith('@')) {
        commitTime = Number(line.slice(1)) * 1000;
        continue;
      }
      // Newest commits come first, so the first time we see a file wins.
      const key = pathKey(path.join(top, line));
      if (!times.has(key)) times.set(key, commitTime);
    }

    // -z keeps odd file names intact. Each entry is "XY path".
    const status = git(top, ['status', '--porcelain', '-z', '--untracked-files=no', '--', scope]);
    for (const entry of status.split('\0')) {
      if (entry.length > 3) times.delete(pathKey(path.join(top, entry.slice(3))));
    }
  } catch {
    // Not a git repo, or git is not installed. File mtimes are used instead.
  }
  return { times, shallow };
}

function git(cwd, args) {
  return execFileSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore']
  });
}
