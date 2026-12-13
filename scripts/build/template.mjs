// ============================================================
// scripts/build/template.mjs
// Fills in the page with your settings.
// ============================================================

import { APP_DIR } from '../shared/paths.mjs';

// The links in the footer. Empty ones don't show.
const LINK_ICONS = {
  github: { label: 'GitHub', icon: 'footer/github' },
  kofi: { label: 'Ko-fi', icon: 'footer/kofi' }
};

export function renderPage(template, { config, version, icons, preview }) {
  const values = {
    base: escapeHtml(config.base),
    app: escapeHtml(`${config.base}${APP_DIR}`),
    preview,
    version: escapeHtml(version),
    footerLinks: renderFooterLinks(config, icons),
    // Inside the page itself, so they show right away.
    keyboardIcon: footerIcon(icons, 'footer/keyboard'),
    loader: icons['ui/loading']
  };

  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (!(key in values)) throw new Error(`src/index.html uses an unknown placeholder: ${match}`);
    return values[key];
  });
}

const footerIcon = (icons, name) => icons[name].replace('<svg ', '<svg width="16" height="16" ');

function renderFooterLinks(config, icons) {
  return Object.entries(LINK_ICONS)
    .filter(([name]) => config.links[name])
    .map(([name, { label, icon }]) => {
      const href = escapeHtml(config.links[name]);
      return `<a class="footer-icon" href="${href}" target="_blank" rel="noreferrer" aria-label="${label}" title="${label}">${footerIcon(icons, icon)}</a>`;
    })
    .join('\n        ');
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
