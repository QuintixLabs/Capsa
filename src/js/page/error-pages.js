// ============================================================
// page/error-pages.js
// The 404 page and the error page.
// ============================================================

import { el } from '../shared/dom.js';

export function renderNotFound(root, { path, base }) {
  root.replaceChildren(
    el('section', { class: 'not-found' },
      el('h1', { class: 'not-found-code' }, '404'),
      el('p', { class: 'meta' }, 'Nothing here at ', el('code', {}, path), '.'),
      el('a', { class: 'button', href: base, 'data-nav': true }, 'Back to the index'))
  );
}

// When the file list could not be loaded.
export function renderError(root, message) {
  root.replaceChildren(
    el('section', { class: 'not-found' },
      el('h1', { class: 'title' }, "Couldn't load the files"),
      el('p', { class: 'meta' }, message),
      el('button', { type: 'button', class: 'button', onclick: () => location.reload() }, 'Try again'))
  );
}
