#!/usr/bin/env node
// ============================================================
// scripts/cleanup.mjs
// Frees space on GitHub: removes files deleted over 7 days ago.
// ============================================================

import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DAYS = 7;
const MB = 1024 * 1024;

if (process.argv.includes('--filter')) filterCommit();
else cleanUp();

// ------------------------------------------------------------
// Cleaning up
// ------------------------------------------------------------

function cleanUp() {
  const { folder = 'files' } = JSON.parse(readFileSync('capsa.config.json', 'utf8'));
  const inside = `${path.posix.normalize(folder.replaceAll('\\', '/')).replace(/\/$/, '')}/`;
  if (/^(\.|\/)/.test(inside)) return done(`Your files are in "${folder}", so there is nothing to clean up.`);

  const branch = git('symbolic-ref', '--short', 'HEAD').trim();
  const before = git('rev-parse', 'HEAD').trim();
  const recent = recentCommits();
  const keep = new Set(recent.flatMap(blobsIn));
  const old = oldFiles(inside, keep);
  if (!old.size) return done('No old deleted files to clean up.');

  const first = firstCommitWith(old, inside);
  const trees = recent.map(treeOf);
  const dates = fileDates(inside);

  const list = path.join(mkdtempSync(path.join(tmpdir(), 'capsa-')), 'remove.json');
  writeFileSync(list, JSON.stringify({ inside, blobs: [...old.keys()] }));
  // Commits before the first one that changes stay exactly as they are.
  const parents = git('rev-list', '--parents', '-1', first).trim().split(' ').slice(1).map((hash) => `^${hash}`);
  git('filter-branch', '--index-filter', `"${process.execPath}" "${fileURLToPath(import.meta.url)}" --filter`, '--prune-empty', '--', branch, ...parents,
    { CAPSA_REMOVE: list, FILTER_BRANCH_SQUELCH_WARNING: '1' });

  // Nothing is sent to GitHub unless all of this is still the same.
  const left = new Set(git('log', '--format=%T').split('\n'));
  if (treeOf('HEAD') !== treeOf(before)) throw new Error('the files would have changed. Nothing was cleaned up.');
  if (!trees.every((tree) => left.has(tree))) throw new Error('the last 7 days would have changed. Nothing was cleaned up.');
  if (fileDates(inside) !== dates) throw new Error('the dates would have changed. Nothing was cleaned up.');

  // Without this, Git uploads all files again, and GitHub refuses more than 2 GB.
  git('repack', '-d', '-q');
  git('multi-pack-index', 'write', '--bitmap', '--no-progress');

  // Stops if someone added files in the meantime.
  try {
    git('push', `--force-with-lease=${branch}:${before}`, 'origin', `HEAD:${branch}`);
  } catch {
    return done("GitHub didn't accept the cleanup, so nothing changed. If you just added files, it tries again next time. If your branch is protected, allow force pushes or set \"autoCleanup\" to false.");
  }

  const size = [...old.values()].reduce((sum, file) => sum + file.size, 0);
  const current = new Set(git('ls-files', '-z').split('\0'));
  done([
    `Removed ${old.size} old files (${(size / MB).toFixed(1)} MB) that were deleted or replaced over ${DAYS} days ago:`, '',
    ...[...old.values()].slice(0, 100).map(({ name }) => `- ${name}${current.has(name) ? ' (old version)' : ''}`), '',
    'If you use Git on your PC, run this there once: `git pull --rebase --autostash`'
  ].join('\n'));
}

// Runs for every commit: takes the old files out of it.
function filterCommit() {
  const { inside, blobs } = JSON.parse(readFileSync(process.env.CAPSA_REMOVE, 'utf8'));
  const remove = new Set(blobs);
  const entries = git('ls-files', '-s', '-z').split('\0').filter(Boolean).map((line) => {
    const [info, name] = split(line, '\t');
    return { hash: info.split(' ')[1], name };
  });
  const gone = entries.filter(({ hash, name }) => remove.has(hash) && name.startsWith(inside));
  if (!gone.length) return;
  const input = gone.map(({ name }) => `0 ${'0'.repeat(40)}\t${name}\0`).join('');
  const result = spawnSync('git', ['update-index', '-z', '--index-info'], { input });
  if (result.status !== 0) process.exit(1);
}

// ------------------------------------------------------------
// Reading the history
// ------------------------------------------------------------

// The last 7 days, and how everything was right before each of those commits.
function recentCommits() {
  const since = Date.now() / 1000 - DAYS * 24 * 60 * 60;
  const commits = new Set([git('rev-parse', 'HEAD').trim()]);
  for (const line of git('log', '--format=%ct %H %P').trim().split('\n')) {
    const [time, hash, ...parents] = line.trim().split(' ');
    if (Number(time) >= since) [hash, ...parents].forEach((commit) => commits.add(commit));
  }
  return [...commits];
}

function treeOf(commit) {
  return git('rev-parse', `${commit}^{tree}`).trim();
}

function blobsIn(commit) {
  return git('ls-tree', '-r', '-z', commit).split('\0').filter(Boolean).map((line) => line.split('\t')[0].split(' ')[2]);
}

// Every version of every file that nobody needs anymore.
function oldFiles(inside, keep) {
  const names = new Map();
  for (const line of git('rev-list', '--objects', 'HEAD', '--', inside).split('\n')) {
    const [hash, name] = split(line, ' ');
    if (name?.startsWith(inside) && !keep.has(hash)) names.set(hash, name);
  }
  if (!names.size) return names;
  const info = spawnSync('git', ['cat-file', '--batch-check'], { input: `${[...names.keys()].join('\n')}\n`, encoding: 'utf8', maxBuffer: 1024 * MB });
  const old = new Map();
  for (const line of info.stdout.trim().split('\n')) {
    const [hash, type, size] = line.split(' ');
    if (type === 'blob') old.set(hash, { name: names.get(hash), size: Number(size) });
  }
  return old;
}

function firstCommitWith(old, inside) {
  let commit = null;
  for (const line of git('log', '--reverse', '--topo-order', '--root', '-m', '--raw', '--no-abbrev', '--no-renames', '--format=@%H', '--', inside).split('\n')) {
    if (line.startsWith('@')) commit = line.slice(1, 41);
    else if (line.startsWith(':') && old.has(line.split(' ')[3])) return commit;
  }
  throw new Error("couldn't find where the old files were added. Nothing was cleaned up.");
}

// The "Last modified" dates on the site come from here.
function fileDates(inside) {
  const current = new Set(git('ls-files', '-z', '--', inside).split('\0'));
  const dates = new Map();
  let time = '';
  for (const line of git('-c', 'core.quotePath=false', 'log', '--format=@%ct', '--name-only', '--', inside).split('\n')) {
    if (line.startsWith('@')) time = line;
    else if (current.has(line) && !dates.has(line)) dates.set(line, time);
  }
  return JSON.stringify([...dates].sort());
}

// ------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------

function git(...args) {
  const env = typeof args.at(-1) === 'object' ? args.pop() : {};
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1024 * MB, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, ...env } });
}

function split(line, by) {
  const at = line.indexOf(by);
  return at < 0 ? [line] : [line.slice(0, at), line.slice(at + 1)];
}

function done(text) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}
