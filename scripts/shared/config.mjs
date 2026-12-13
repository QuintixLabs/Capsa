// ============================================================
// scripts/shared/config.mjs
// Reads and checks capsa.config.json.
// ============================================================

import { promises as fs } from 'node:fs';
import { CONFIG_PATH } from './paths.mjs';

const DEFAULTS = {
  title: 'Capsa',
  folder: 'files',
  base: '/',
  intro: [],
  links: {},
  host: null,
  plan: 'free',
  autoUpdate: true,
  autoCleanup: true
};

// --base=/repo/ wins over the config. The GitHub Pages workflow uses it.
export async function loadConfig() {
  const config = await readConfig();
  const base = process.argv.find((arg) => arg.startsWith('--base='));
  if (base) config.base = normalizeBase(base.slice('--base='.length));
  return config;
}

async function readConfig() {
  let raw;
  try {
    raw = await fs.readFile(CONFIG_PATH, 'utf8');
  } catch {
    return normalize({});
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`capsa.config.json is not valid JSON: ${err.message}`);
  }
  return normalize(parsed);
}

function normalize(input) {
  const config = { ...DEFAULTS, ...input, links: { ...DEFAULTS.links, ...input.links } };

  expect(typeof config.title === 'string', '"title" must be text.');
  expect(typeof config.folder === 'string' && config.folder.length > 0, '"folder" must be a folder path.');
  expect(typeof config.base === 'string', '"base" must be a path like "/" or "/my-repo/".');
  expect(Array.isArray(config.intro) && config.intro.every((line) => typeof line === 'string'),
    '"intro" must be a list of text lines.');

  expect(config.host === null || typeof config.host === 'string',
    '"host" must be a host name like "cloudflare", or null to detect it.');
  expect(config.plan === 'free' || config.plan === 'paid',
    '"plan" must be "free" or "paid" (your plan on the host: it changes Cloudflare\'s file limit and Vercel\'s CLI limit).');

  expect(typeof config.autoUpdate === 'boolean', '"autoUpdate" must be true or false, without quotes.');
  expect(typeof config.autoCleanup === 'boolean', '"autoCleanup" must be true or false, without quotes.');

  for (const [name, url] of Object.entries(config.links)) {
    expect(!url || /^https?:\/\//.test(url), `"links.${name}" must be a full link like "https://example.com", or empty to hide it.`);
  }

  config.base = normalizeBase(config.base);
  return config;
}

// "", "/", "repo", "/repo", "/repo/" all become "/" or "/repo/".
function normalizeBase(base) {
  const trimmed = base.trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

function expect(condition, message) {
  if (!condition) throw new Error(`capsa.config.json: ${message}`);
}
