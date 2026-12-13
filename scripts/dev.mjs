#!/usr/bin/env node
// ============================================================
// scripts/dev.mjs
// npm run dev: builds, serves, and rebuilds when you save.
// ============================================================

import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import path from 'node:path';
import { ROOT, SRC_DIR, CONFIG_PATH } from './shared/paths.mjs';
import { loadConfig } from './shared/config.mjs';
import { cyan, grey, yellow } from './shared/log.mjs';

const buildArgs = ['scripts/build.mjs', '--dev', ...process.argv.slice(2)];

// ------------------------------------------------------------
// Building
// ------------------------------------------------------------

// Open tabs listen here (see serve.mjs) and reload when a build finishes.
const tabs = new Set();
globalThis.capsaDev = { tabs };

let building = false;
let again = false;

function build() {
  if (building) {
    again = true; // a change came in during this build: build once more after it
    return Promise.resolve();
  }
  building = true;
  return new Promise((resolve) => {
    const child = spawn(process.execPath, buildArgs, { cwd: ROOT, stdio: 'inherit' });
    child.on('exit', (code) => {
      building = false;
      if (code === 0) {
        for (const tab of tabs) tab.write('data: reload\n\n');
      } else {
        console.log(yellow('  Fix the problem above and save; it builds again on its own.\n'));
      }
      if (again) {
        again = false;
        build();
      }
      resolve(code);
    });
  });
}

await build();
await import('./serve.mjs');

// ------------------------------------------------------------
// Watching
// ------------------------------------------------------------

// Saving can fire several events, so wait 150 ms.
const config = await loadConfig();
const filesDir = path.resolve(ROOT, config.folder);
let timer = null;
const onChange = (where) => (event, name) => {
  if (name && /(^|[\\/])(\.git|node_modules)([\\/]|$)|~$|\.swp$/.test(name)) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    console.log(`  ${cyan('Changed:')} ${path.join(where, name || '')}`);
    build();
  }, 150);
};

const scripts = ['build', 'hosts', 'shared', 'update'].map((name) => path.join(ROOT, 'scripts', name));
for (const dir of [SRC_DIR, filesDir, ...scripts]) {
  try {
    watch(dir, { recursive: true }, onChange(path.relative(ROOT, dir)));
  } catch (err) {
    console.warn(yellow(`  Can't watch ${path.relative(ROOT, dir)}: ${err.message}`));
  }
}
// Watch the folder: editors often replace the file when saving.
const only = (file, handler) => (event, name) => { if (name === file) handler(event, name); };
watch(ROOT, only(path.basename(CONFIG_PATH), onChange('')));
watch(path.join(ROOT, 'scripts'), only('build.mjs', onChange('scripts')));

console.log(grey('  Watching for changes. Save a file and open tabs reload by themselves.\n'));
