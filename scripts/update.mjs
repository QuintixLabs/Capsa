#!/usr/bin/env node
// ============================================================
// scripts/update.mjs
// npm run update: saves the newest Capsa in your copy.
// ============================================================

import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { CODE_DIR } from './shared/paths.mjs';
import { green, paint } from './shared/log.mjs';
import { compareVersions, newestVersion } from './update/releases.mjs';
import { buildWith, currentVersion, prepareUpdate, writeFiles } from './update/prepare.mjs';

let update = null;
try {
  const current = currentVersion();
  const newest = await newestVersion();
  if (compareVersions(newest, current) <= 0) {
    done(`You already have the newest Capsa (${current}).`);
  } else {
    update = prepareUpdate(newest);
    if (update.conflicts.length) {
      throw new Error(`you and Capsa both changed the same lines in:\n${update.conflicts.map((file) => `    - ${file.replaceAll('\\', '/')}`).join('\n')}\n  Nothing was changed.`);
    }
    const build = buildWith(update.updated, [], { dist: path.join(update.temp, 'dist') });
    if (!build.ok) throw new Error(`your site doesn't build with Capsa ${newest}. Nothing was changed.\n${build.problem}`);
    writeFiles(update.files, CODE_DIR);
    done(`Updated from Capsa ${current} to ${newest}.`);
  }
} catch (err) {
  console.error(`\n  ${paint(`Build failed: ${err.message}`).replace('Build failed:', 'Not updated:')}\n`);
  note(`Not updated: ${err.message}`);
  process.exitCode = 1;
} finally {
  update?.clean();
}

function done(text) {
  console.log(`\n  ${green(text)}\n`);
  note(text);
}

// In the Update Capsa workflow, GitHub shows this on the page of the run.
function note(text) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}
