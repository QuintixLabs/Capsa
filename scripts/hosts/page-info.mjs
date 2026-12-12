// ============================================================
// scripts/hosts/page-info.mjs
// What the page shows about the host and its limits.
// ============================================================

import { HOSTS, MB } from './hosts.mjs';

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
    ownFiles: maxFiles ? ownFiles : 0
  };
}
