#!/usr/bin/env node
// ============================================================
// scripts/build.mjs
// Builds the site into dist/.
// ============================================================

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { loadConfig } from './shared/config.mjs';
import { gitModifiedTimes } from './build/git-times.mjs';
import { detectHost } from './hosts/detect.mjs';
import { checkLimits, limitReport, limitSamples } from './hosts/check.mjs';
import { hostInfo } from './hosts/page-info.mjs';
import { scanDirectory, isIgnored } from './build/scan.mjs';
import { renderPage } from './build/template.mjs';
import { previewTags } from './build/preview.mjs';
import { joinStyles } from './build/styles.mjs';
import { readIcons } from './build/icons.mjs';
import { writeFolderPages, copyTree, put, prune } from './build/output.mjs';
import { paint, bold, grey } from './shared/log.mjs';
import { buildWithNewest } from './update/auto.mjs';
import { CODE_DIR, ROOT, SRC_DIR, DIST_DIR, APP_DIR, toPosix } from './shared/paths.mjs';

// These names at the top of files/ would overwrite Capsa's own files.
const RESERVED = new Set(['index.html', '404.html', APP_DIR]);

try {
  await build();
} catch (err) {
  console.error(`\n  ${paint(`Build failed: ${err.message}`)}\n`);
  process.exit(1);
}

// ------------------------------------------------------------
// Build
// ------------------------------------------------------------

async function build() {
  const started = Date.now();
  const config = await loadConfig();
  const args = process.argv.slice(2);
  // npm run dev never updates, so nothing changes while someone works on Capsa.
  if (config.autoUpdate && !args.includes('--dev') && !args.includes('--no-update')) {
    if (await buildWithNewest(args)) return;
  }

  const { version } = JSON.parse(await fs.readFile(path.join(CODE_DIR, 'package.json'), 'utf8'));
  const filesDir = path.resolve(ROOT, config.folder);
  const { host, live } = detectHost({ configHost: config.host });
  const dev = process.argv.includes('--dev');

  // Git drops empty folders, so no files/ means every file was deleted. The site has to go empty too.
  if (config.folder === 'files') await fs.mkdir(filesDir, { recursive: true });
  if (!(await isDirectory(filesDir))) {
    throw new Error(`The files folder "${config.folder}" does not exist. Create it and put your files inside.`);
  }

  // 1. Scan files/ into one tree.
  const files = [];
  const links = [];
  const git = gitModifiedTimes(filesDir);
  const tree = await scanDirectory(filesDir, {
    modifiedTimes: git.times,
    onFile(fullPath, file) {
      files.push({ path: toPosix(path.relative(filesDir, fullPath)), size: file.size });
    },
    onLink(fullPath) {
      links.push(toPosix(path.relative(filesDir, fullPath)));
    }
  });
  tree.name = '';

  const clashes = tree.children.filter((child) => RESERVED.has(child.name)).map((child) => child.name);
  if (clashes.length) {
    throw new Error(`These names are used by Capsa, rename them in your files folder: ${clashes.join(', ')}`);
  }

  // Capsa's own files count toward the limit too.
  const ownFiles = countFolders(tree) + 3 // 404.html, favicon.ico, .nojekyll
    + (await countFiles(path.join(SRC_DIR, 'js'))) - (dev ? 0 : await countFiles(path.join(SRC_DIR, 'js', 'dev')))
    + (await countFiles(path.join(SRC_DIR, 'assets'))) - (await countFiles(path.join(SRC_DIR, 'assets', 'banners')))
    - (await countFiles(path.join(SRC_DIR, 'assets', 'buttons'))) - (await countFiles(path.join(SRC_DIR, 'assets', 'icons')))
    + 3; // capsa.css, icon-list.js, manifest.json
  const limits = checkLimits(host, files, { extraFiles: ownFiles, plan: config.plan });
  const report = limitReport(host, limits, { live });
  if (limits.errors.length) {
    console.error(`\n  ${report.map(paint).join('\n  ')}\n`);
    process.exit(1);
  }

  // 2. Copy your files and Capsa. Only what changed, so big files stay fast.
  const out = new Set(); // every file this build puts in dist/
  await copyTree(filesDir, DIST_DIR, out, (name) => !isIgnored(name));
  const app = path.join(DIST_DIR, APP_DIR);
  // The dev/ folder is only for npm run dev.
  const skip = dev ? ['background.js'] : ['background.js', 'dev'];
  await copyTree(path.join(SRC_DIR, 'js'), path.join(app, 'js'), out, (name) => !skip.includes(name));
  // Browsers only let it handle downloads from up here.
  await copyTree(path.join(SRC_DIR, 'js', 'listing', 'download', 'background.js'), path.join(app, 'sw.js'), out);
  const icons = await readIcons();
  await put(path.join(app, 'js', 'shared', 'icon-list.js'), `export default ${JSON.stringify(icons, null, 2)};\n`, out);
  await put(path.join(app, 'css', 'capsa.css'), await joinStyles({ dev }), out);
  await copyTree(path.join(SRC_DIR, 'assets'), app, out, (name) => !['banners', 'buttons', 'icons'].includes(name)); // the first two are for the README
  // Your own favicon.ico wins.
  if (!tree.children.some((child) => child.name === 'favicon.ico')) {
    await copyTree(path.join(SRC_DIR, 'assets', 'logos', 'background', 'favicon.ico'), path.join(DIST_DIR, 'favicon.ico'), out);
  }

  const manifest = {
    capsa: version,
    generated: Date.now(),
    site: { title: config.title, intro: config.intro },
    host: live ? hostInfo(host, { plan: config.plan, ownFiles }) : null, // storage bar only where the limit is real
    // Turns on the toolbox. Only npm run dev does this.
    dev,
    // For "Test limit messages" in the toolbox.
    devLimits: dev ? limitSamples() : undefined,
    tree
  };
  await put(path.join(DIST_DIR, APP_DIR, 'manifest.json'), JSON.stringify(manifest), out);

  // 3. Put the page in every folder that has no index.html of its own.
  const template = await fs.readFile(path.join(SRC_DIR, 'index.html'), 'utf8');
  const pageFor = (folder, segments) => renderPage(template, { config, version, icons, preview: previewTags({ site: config.title, segments, folder }) });
  const pageCount = await writeFolderPages(DIST_DIR, tree, pageFor, out);
  // Hosts show this page when something does not exist.
  await put(path.join(DIST_DIR, '404.html'), pageFor(), out);
  // Stop GitHub Pages from hiding the _capsa folder.
  await put(path.join(DIST_DIR, '.nojekyll'), '', out);
  // Remove whatever an earlier build left that this one didn't make.
  await prune(DIST_DIR, out);

  // 4. Report.
  console.log(`\n  ${bold(`Capsa v${version}`)}: ${files.length} files in ${pageCount} folders, ${grey(`built in ${Date.now() - started} ms`)}`);
  if (manifest.dev) console.log(grey('  Dev build: the toolbox is in the footer'));
  for (const line of report) console.log(`  ${paint(line)}`);
  if (links.length) {
    console.warn(`  ${paint(`Heads up: skipped ${links.join(', ')}, because links can point to private files. Copy the real files there instead.`)}`);
  }
  if (git.shallow) {
    console.warn(`  ${paint('Heads up: this is a shallow git clone, so "Last modified" dates may all look the same.')}`);
  }
  console.log('');
}

// ------------------------------------------------------------
// Counting
// ------------------------------------------------------------

function countFolders(folder) {
  return 1 + folder.children.filter((child) => child.children).reduce((sum, child) => sum + countFolders(child), 0);
}

async function countFiles(dir) {
  if (!(await isDirectory(dir))) return 0;
  const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).length;
}

async function isDirectory(dir) {
  try {
    return (await fs.stat(dir)).isDirectory();
  } catch {
    return false;
  }
}
