// ============================================================
// scripts/hosts/page-info.mjs
// What the page shows about the host and its limits.
// ============================================================

import { HOSTS, MB, n } from './hosts.mjs';

// ownFiles: how many files Capsa adds. They count toward the limit.
export function hostInfo(host, { plan = 'free', ownFiles = 0 } = {}) {
  if (!host) return null;
  const maxFiles = typeof host.maxFiles === 'function' ? host.maxFiles(plan) : host.maxFiles ?? null;
  const key = Object.keys(HOSTS).find((k) => HOSTS[k] === host);
  return {
    name: host.name,
    maxFiles,
    maxSiteSize: host.maxSiteSize ?? null,
    maxFolderFiles: key === 'netlify' ? 54000 : null,
    maxFileSize: host.maxFileSize ?? (key === 'netlify' ? 10 * MB : null),
    ownFiles: maxFiles ? ownFiles : 0,
    rules: rulesFor(key, { plan, ownFiles })
  };
}

const STOPS = 'Going over stops the deploy.';

function rulesFor(key, { plan, ownFiles }) {
  switch (key) {
    case 'cloudflare': return [
      ['Number of files', `${plan === 'paid' ? '100,000' : '20,000'} per site on the ${plan} plan${plan === 'free' ? ' (100,000 on the paid plan)' : ''}. Capsa's own files count too: ${n(ownFiles)} right now, a page for each folder plus its styles and icons. ${STOPS}`],
      ['File size', `25 MB per file. A bigger file stops the deploy.`]
    ];
    case 'github-pages': return [
      ['File size', `100 MB per file. A bigger file stops the deploy.`],
      ['Total size', '1 GB per site. GitHub may ask you to slim down a site that goes over.']
    ];
    case 'netlify': return [
      ['Number of files', `54,000 in each folder (the bar shows the folder you're in). Capsa adds 1 file to each folder, its page (4 in the top folder), and those count too. No limit in total, so more folders means more room. ${STOPS}`],
      ['File size', 'No hard limit, but Netlify advises 10 MB or less per file. Bigger files still upload, they may just load slowly.']
    ];
    case 'vercel': return [
      ['Built from GitHub', "Vercel has no limit here, but GitHub doesn't accept files over 100 MB, and suggests keeping a repo under 1 GB."],
      ['Uploaded with the Vercel CLI', plan === 'paid'
        ? '1 GB in total and 15,000 files.'
        : '100 MB in total on the free plan (1 GB on the paid plan), and 15,000 files.']
    ];
    default: return [];
  }
}
