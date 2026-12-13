// ============================================================
// scripts/hosts/hosts.mjs
// Every host and its limits.
// ============================================================

// Where the limits come from (checked December 2026):
//   Cloudflare    developers.cloudflare.com/workers/platform/limits
//   GitHub Pages  docs.github.com/pages
//   Netlify       docs.netlify.com/site-deploys/overview
//   Vercel        vercel.com/docs/limits
//   GitHub        docs.github.com/repositories (repository limits)

export const MB = 1024 * 1024;
export const GB = 1024 * MB;

// ------------------------------------------------------------
// Hosts and their limits
// ------------------------------------------------------------

// GitHub is last: its Actions can also deploy to the other hosts.
export const HOSTS = {
  cloudflare: {
    name: 'Cloudflare',
    detect: (env) => env.WORKERS_CI === '1' || env.CF_PAGES === '1',
    maxFileSize: 25 * MB,
    maxFiles: (plan) => (plan === 'paid' ? 100000 : 20000),
    check({ files, totalFiles, plan }, report) {
      for (const file of files) {
        if (file.size > 25 * MB) report.error(`${file.path} is ${formatMB(file.size)}, Cloudflare allows 25 MB per file`);
      }
      const max = this.maxFiles(plan);
      const where = `Cloudflare's ${plan} plan`;
      if (totalFiles > max) {
        report.error(`${n(totalFiles)} files with Capsa's own, ${where} allows ${n(max)}`
          + (plan === 'free' ? ' (on the paid plan, set "plan": "paid" in capsa.config.json)' : ''));
      } else if (totalFiles > max * 0.9) report.warn(`${n(totalFiles)} of ${n(max)} files used on ${where}`);
    }
  },
  netlify: {
    name: 'Netlify',
    detect: (env) => env.NETLIFY === 'true',
    check({ files, folders }, report) {
      for (const [folder, count] of folders) {
        if (count > 54000) report.error(`${folder || '/'} has ${n(count)} files with Capsa's own, Netlify allows 54,000 per folder`);
      }
      list(report, files.filter((f) => f.size > 10 * MB),
        (f) => `${f.path} is ${formatMB(f.size)}, Netlify advises files of 10 MB or less (it may load slowly)`);
    }
  },
  vercel: {
    name: 'Vercel',
    detect: (env) => env.VERCEL === '1',
    // GitHub's limit. Vercel has none of its own.
    maxFileSize: 100 * MB,
    check({ files, totalSize, plan }, report) {
      list(report, files.filter((f) => f.size > 100 * MB),
        (f) => `${f.path} is ${formatMB(f.size)}, GitHub won't accept files over 100 MB, so Vercel can't build it from GitHub`);
      // Uploads with the Vercel CLI have their own limits.
      const max = plan === 'paid' ? 1 * GB : 100 * MB;
      if (totalSize > max) report.warn(`${formatMB(totalSize)} in total. Fine when Vercel builds from Git, but uploading with the Vercel CLI on the ${plan} plan allows ${formatMB(max)}`);
      if (files.length > 15000) report.warn(`${n(files.length)} files. Fine when Vercel builds from Git, but uploading with the Vercel CLI allows 15,000`);
    }
  },
  'github-pages': {
    name: 'GitHub Pages',
    detect: (env) => env.GITHUB_ACTIONS === 'true',
    maxFileSize: 100 * MB,
    maxSiteSize: 1 * GB,
    check({ files, totalSize }, report) {
      for (const file of files) {
        if (file.size > 100 * MB) report.error(`${file.path} is ${formatMB(file.size)}, GitHub Pages allows 100 MB per file`);
      }
      if (totalSize > 1 * GB) report.warn(`${formatMB(totalSize)} in total, GitHub Pages sites should stay under 1 GB`);
      else if (totalSize > 0.9 * GB) report.warn(`${formatMB(totalSize)} of 1 GB used on GitHub Pages`);
    }
  }
};

export const HOST_KEYS = Object.keys(HOSTS);

// ------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------

// Long lists (say 300 big files) show the first few, then a count.
function list(report, items, message, max = 5) {
  items.slice(0, max).forEach((item) => report.warn(message(item)));
  if (items.length > max) report.warn(`…and ${items.length - max} more like these`);
}

export function formatMB(bytes) {
  const text = bytes >= GB ? `${(bytes / GB).toFixed(2)} GB` : `${(bytes / MB).toFixed(1)} MB`;
  return text.replace(/\.0+ /, ' '); // "100.0 MB" -> "100 MB"
}

// 20260 -> "20,260"
export function n(count) {
  return count.toLocaleString('en-US');
}
