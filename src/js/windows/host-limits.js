// ============================================================
// windows/host-limits.js
// The "?" window with the limits of your host.
// ============================================================

import { el } from '../shared/dom.js';
import { uiIcon } from '../shared/icons.js';
import { createModal } from './modal.js';

let modal = null;

export function openHostLimits(host, base) {
  if (!modal) {
    modal = createModal({ className: 'host-rules', labelledBy: 'host-rules-title' });
  }
  const { dialog, close } = modal;
  dialog.replaceChildren(
    el('header', { class: 'modal-header' },
      el('h2', { id: 'host-rules-title', class: 'modal-title' }, `Limits on ${host.name}`),
      el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Close', onclick: close }, uiIcon(base, 'close'))),
    el('dl', { class: 'host-rules-list' },
      host.rules.map(([title, text]) => el('div', { class: 'host-rule' }, el('dt', {}, title), el('dd', {}, text)))));
  modal.open();
}
