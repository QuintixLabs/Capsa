// ============================================================
// scripts/update/auto.mjs
// Auto updates: builds the site with the newest Capsa.
// ============================================================

import { green, grey, paint } from '../shared/log.mjs';
import { compareVersions, isBigStep, newestVersion } from './releases.mjs';
import { buildWith, currentVersion, prepareUpdate } from './prepare.mjs';

// Returns true when the site is built. If anything goes wrong, the normal build does it.
export async function buildWithNewest(args) {
  const current = currentVersion();
  let update = null;
  try {
    const newest = await newestVersion();
    if (compareVersions(newest, current) <= 0) return false;
    if (isBigStep(current, newest)) {
      say(`Capsa ${newest} is out. It's a big update, so it doesn't install by itself. See the README to update.`);
      return false;
    }

    update = prepareUpdate(newest);
    if (update.conflicts.length) {
      say(`Capsa ${newest} is out, but you and Capsa both changed the same lines in ${update.conflicts.map((file) => file.replaceAll('\\', '/')).join(', ')}. Building with ${current}.`);
      return false;
    }
    const build = buildWith(update.updated, args);
    if (!build.ok) {
      say(`Capsa ${newest} didn't build with your files. Building with ${current}.`);
      return false;
    }
    process.stdout.write(build.output.replace(/\n+$/, '\n'));
    console.log(`  ${green(`Updated to Capsa ${newest}`)}\n`);
    return true;
  } catch (err) {
    console.log(grey(`\n  Couldn't check for a newer Capsa (${err.message.split('\n')[0]}). Building with ${current}.`));
    return false;
  } finally {
    update?.clean();
  }
}

const say = (text) => console.log(`\n  ${paint(`Heads up: ${text}`)}`);
