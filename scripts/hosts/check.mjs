// ============================================================
// scripts/hosts/check.mjs
// Checks if your files fit on the host.
// ============================================================

import { HOSTS, MB, GB, formatMB } from './hosts.mjs';

// Errors stop the build, warnings do not.
export function checkLimits(host, files, { extraFiles = 0, plan = 'free', env = process.env } = {}) {
  const result = { errors: [], warnings: [] };
  if (!host) return result;
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  // Files per folder. Capsa adds 1 to each, and 4 to the top one.
  const folders = new Map([['', 4]]);
  for (const file of files) {
    const parts = file.path.split('/').slice(0, -1);
    for (let i = 1; i <= parts.length; i++) {
      const folder = parts.slice(0, i).join('/');
      if (!folders.has(folder)) folders.set(folder, 1);
    }
  }
  for (const file of files) {
    const folder = file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/')) : '';
    folders.set(folder, (folders.get(folder) || 0) + 1);
  }
  host.check({
    plan,
    files,
    folders,
    totalFiles: files.length + extraFiles,
    totalSize
  }, { error: (m) => result.errors.push(m), warn: (m) => result.warnings.push(m) });
  // Only when the host builds it from GitHub, not on your PC. GitHub Pages warns at 1 GB already.
  if (host.detect(env) && host !== HOSTS['github-pages'] && totalSize >= 8 * GB) {
    result.warnings.push(`your files are ${formatMB(totalSize)}. GitHub recommends keeping your repo under 10 GB, and deleted files still count`);
  }
  return result;
}

// The lines the build prints.
export function limitReport(host, result, { live = true } = {}) {
  if (!host) return [];
  if (result.errors.length) {
    return [
      `Build failed: Some files won't fit on ${host.name}:`,
      ...result.errors.map((e) => `    - ${e}`)
    ];
  }
  return [
    live ? `Building on ${host.name}: all files fit` : `Checked against ${host.name} (from capsa.config.json): all files fit`,
    ...result.warnings.map((w) => `Heads up: ${w}`)
  ];
}

// Made-up examples for "Test limit messages" in the toolbox.
export function limitSamples() {
  const fake = (count, size, folder = 'videos') =>
    Array.from({ length: count }, (_, i) => ({ path: `${folder}/clip-${String(i + 1).padStart(3, '0')}.mp4`, size }));
  const cases = [
    ['cloudflare', 'A file over 25 MB', [...fake(3, 4 * MB), { path: 'videos/trailer-4k.mp4', size: 31.4 * MB }]],
    ['cloudflare', 'Too many files', fake(20100, 30 * 1024, 'photos'), 160],
    ['cloudflare', 'Close to the file limit', fake(18200, 30 * 1024, 'photos'), 160],
    ['cloudflare', 'Paid plan: 100,000 files', fake(20100, 30 * 1024, 'photos'), 160, 'paid'],
    ['github-pages', 'A file over 100 MB', [...fake(2, 20 * MB), { path: 'backups/site-backup.zip', size: 140 * MB }]],
    ['github-pages', 'Site over 1 GB', fake(60, 19 * MB)],
    ['netlify', 'Too many files in one folder', fake(54200, 2 * 1024, 'thumbnails')],
    ['netlify', 'Files over 10 MB', [...fake(2, 14 * MB), { path: 'music/mix.mp3', size: 22 * MB }]],
    ['vercel', 'Over 100 MB (CLI uploads)', fake(12, 12 * MB)],
    ['vercel', 'All fine', fake(40, 1 * MB)]
  ];
  return cases.map(([key, title, files, extraFiles = 0, plan = 'free']) => {
    const host = HOSTS[key];
    const result = checkLimits(host, files, { extraFiles, plan });
    return { host: host.name, title, stops: result.errors.length > 0, lines: limitReport(host, result) };
  });
}
