// ============================================================
// scripts/hosts/detect.mjs
// Finds out which host is building the site.
// ============================================================

import { HOSTS, HOST_KEYS } from './hosts.mjs';

// live: really building on that host, not just set in the config.
export function detectHost({ argv = process.argv, env = process.env, configHost = null } = {}) {
  const chosen = argv.find((arg) => arg.startsWith('--host='))?.slice('--host='.length);
  if (chosen) return { host: lookup(chosen, '--host'), live: true };
  const detected = Object.values(HOSTS).find((host) => host.detect(env));
  if (detected) return { host: detected, live: true };
  return { host: configHost ? lookup(configHost, 'capsa.config.json "host"') : null, live: false };
}

function lookup(key, where) {
  const host = HOSTS[key];
  if (!host) throw new Error(`Unknown host "${key}" in ${where}. Use one of: ${HOST_KEYS.join(', ')}`);
  return host;
}
