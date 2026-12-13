// ============================================================
// scripts/build/preview.mjs
// What apps like Discord show when someone shares a folder.
// ============================================================

import { formatBytes, plural } from '../../src/js/shared/format.js';
import { escapeHtml } from './template.mjs';

// Those apps don't run JavaScript, so this has to be in the page already.
// Without a folder it's the 404 page, which only gets a title.
export function previewTags({ site, segments = [], folder = null }) {
  const path = segments.length ? `/${segments.join('/')}/` : '';
  const tags = [`<title>${escapeHtml(path ? `${path} | ${site}` : site)}</title>`];
  if (!folder) return tags[0];

  const description = escapeHtml(describe(folder));
  tags.push(
    `<meta name="description" content="${description}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${escapeHtml(path || site)}" />`,
    `<meta property="og:description" content="${description}" />`
  );
  if (path) tags.push(`<meta property="og:site_name" content="${escapeHtml(site)}" />`);
  return tags.join('\n  ');
}

// "24 files in 3 folders · 180 MB", counting everything inside.
function describe(folder) {
  const { files, folders } = count(folder);
  if (!files) return folders ? plural(folders, 'folder') : 'Empty folder';
  return `${plural(files, 'file')}${folders ? ` in ${plural(folders, 'folder')}` : ''} · ${formatBytes(folder.size)}`;
}

function count(folder) {
  const total = { files: 0, folders: 0 };
  for (const child of folder.children) {
    if (!child.children) {
      total.files++;
      continue;
    }
    const inside = count(child);
    total.files += inside.files;
    total.folders += inside.folders + 1;
  }
  return total;
}
