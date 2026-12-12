// ============================================================
// listing/search/filter.js
// The Filter button and its box.
// ============================================================

import { el } from '../../shared/dom.js';
import { icon, uiIcon } from '../../shared/icons.js';

const KINDS = [
  ['folder', 'Folders'],
  ['image', 'Images'],
  ['video', 'Videos'],
  ['audio', 'Audio'],
  ['archive', 'Archives'],
  ['file', 'Other']
];

// counts: how many of each kind are in this folder, like { video: 7, image: 2 }
export function createTypeFilter({ base, counts, onChange }) {
  const present = KINDS.filter(([kind]) => counts[kind]);
  if (!present.length) return null;

  const active = new Set();
  const badge = el('span', { class: 'filter-badge', hidden: true });
  const button = el('button', {
    type: 'button',
    class: 'tool-button',
    'aria-haspopup': 'true',
    'aria-expanded': 'false',
    title: 'Filter by type',
    'aria-label': 'Filter by type'
  }, uiIcon(base, 'filter'), el('span', {}, 'Filter'), badge);

  const boxes = new Map();
  const options = present.map(([kind, label]) => {
    const box = el('input', { type: 'checkbox', class: 'check' });
    boxes.set(kind, box);
    box.addEventListener('change', () => {
      if (box.checked) active.add(kind);
      else active.delete(kind);
      update();
    });
    return el('label', { class: 'filter-option' },
      box,
      icon(base, kind),
      el('span', { class: 'filter-label' }, label),
      el('span', { class: 'filter-count' }, String(counts[kind])));
  });
  const clear = el('button', { type: 'button', class: 'filter-clear', hidden: true, onclick: () => {
    active.clear();
    for (const box of boxes.values()) box.checked = false;
    update();
  } }, 'Show everything');
  const menu = el('div', { class: 'filter-menu', role: 'group', 'aria-label': 'Show only', hidden: true },
    el('div', { class: 'filter-options' }, options),
    clear);
  const root = el('div', { class: 'filter' }, button, menu);

  function update() {
    badge.textContent = String(active.size);
    badge.hidden = active.size === 0;
    clear.hidden = active.size === 0;
    button.classList.toggle('is-on', active.size > 0);
    onChange(active);
  }

  let closeTimer = null;
  const isOpen = () => !menu.hidden && !menu.classList.contains('is-closing');

  // Fades in when it opens and out when it closes.
  function setOpen(open) {
    if (open === isOpen()) return;
    button.setAttribute('aria-expanded', String(open));
    clearTimeout(closeTimer);
    if (open) {
      menu.classList.remove('is-closing');
      menu.hidden = false;
      return;
    }
    menu.classList.add('is-closing');
    closeTimer = setTimeout(() => {
      menu.hidden = true;
      menu.classList.remove('is-closing');
    }, 140);
  }

  button.addEventListener('click', () => setOpen(!isOpen()));
  // Close when clicking anywhere else, or with Esc.
  const closeOutside = (event) => {
    if (!root.isConnected) return document.removeEventListener('click', closeOutside); // folder was left
    if (!root.contains(event.target)) setOpen(false);
  };
  document.addEventListener('click', closeOutside);
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      button.focus();
    }
  });

  return { element: root, active };
}
