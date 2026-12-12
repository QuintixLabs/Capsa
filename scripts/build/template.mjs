// ============================================================
// scripts/build/template.mjs
// Fills in the page with your settings.
// ============================================================

import { APP_DIR } from '../shared/paths.mjs';

// Footer icons Capsa knows about. Anything else in "links" is ignored.
const LINK_ICONS = {
  github: { label: 'GitHub', icon: 'github.svg' },
  kofi: { label: 'Ko-fi', icon: 'kofi.svg' }
};

export function renderPage(template, { config, version, loader }) {
  const values = {
    base: escapeHtml(config.base),
    app: escapeHtml(`${config.base}${APP_DIR}`),
    title: escapeHtml(config.title),
    version: escapeHtml(version),
    footerLinks: renderFooterLinks(config),
    // Inside the page itself, so it shows right away and takes the text color.
    loader: loader.replace(/>\s+</g, '><').replace('<svg ', '<svg aria-hidden="true" ').trim()
  };

  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (!(key in values)) throw new Error(`src/index.html uses an unknown placeholder: ${match}`);
    return values[key];
  });
}

function renderFooterLinks(config) {
  return Object.entries(LINK_ICONS)
    .filter(([name]) => config.links[name])
    .map(([name, { label, icon }]) => {
      const href = escapeHtml(config.links[name]);
      const src = escapeHtml(`${config.base}${APP_DIR}/icons/footer/${icon}`);
      return `<a class="footer-icon" href="${href}" target="_blank" rel="noreferrer" aria-label="${label}" title="${label}"><img src="${src}" width="16" height="16" alt="" draggable="false" /></a>`;
    })
    .join('\n        ');
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
