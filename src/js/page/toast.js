// ============================================================
// page/toast.js
// Small messages in the corner, like "Copied link".
// ============================================================

import { el } from '../shared/dom.js';

// toast('Copied link to', { name: 'x.mp4', type: 'success' })
const MAX_TOASTS = 3;
const ICONS = { success: 'check', error: 'alert', info: 'info', download: 'download' };

const region = el('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
document.body.append(region);

const live = []; // newest last
let iconBase = '/';

export function setToastBase(base) {
  iconBase = base;
}

export function toast(message, { type = 'info', duration = 2600, icon = null, name = null } = {}) {
  const key = name == null ? message : `${message} ${name}`;
  const same = live.find((t) => t.key === key && t.type === type && !t.leaving);
  if (same) {
    same.bump(duration);
    return same;
  }

  const src = icon || `${iconBase}_capsa/icons/ui/${ICONS[type] || ICONS.info}.svg`;
  const text = name == null
    ? el('span', { class: 'toast-text' }, message)
    : el('span', { class: 'toast-text has-name' },
        el('span', { class: 'toast-lead' }, message),
        el('span', { class: 'toast-name' }, name));
  const node = el('div', { class: `toast toast-${type}` },
    el('img', { class: 'toast-icon', src, width: 16, height: 16, alt: '', draggable: 'false' }),
    text);
  region.append(node);

  let timer = null;
  const handle = {
    key,
    type,
    leaving: false,
    bump(ms) {
      node.classList.remove('is-bumped');
      void node.offsetWidth; // restart the pulse
      node.classList.add('is-bumped');
      autoClose(ms);
    },
    dismiss
  };

  function autoClose(ms) {
    clearTimeout(timer);
    timer = setTimeout(dismiss, type === 'error' ? Math.max(ms, 5000) : ms);
  }

  function dismiss() {
    if (handle.leaving) return;
    handle.leaving = true;
    clearTimeout(timer);
    live.splice(live.indexOf(handle), 1);
    node.classList.add('is-leaving');
    // Removed after the fade. The timeout covers browsers with animations off.
    node.addEventListener('animationend', () => node.remove(), { once: true });
    setTimeout(() => node.remove(), 400);
  }

  // Hovering keeps a toast around while you read it.
  node.addEventListener('mouseenter', () => clearTimeout(timer));
  node.addEventListener('mouseleave', () => autoClose(1500));

  autoClose(duration);
  live.push(handle);
  while (live.length > MAX_TOASTS) live[0].dismiss();
  return handle;
}
