// ============================================================
// dev/toolbox.js
// The toolbox in the footer, only in dev mode.
// ============================================================

import { el } from '../shared/dom.js';
import { uiIcon } from '../shared/icons.js';
import { testNotifications } from './toast-tester.js';
import { testStorageBar } from './storage-tester.js';
import { testLimits } from './limit-tester.js';
import { testLoader } from './loader-tester.js';

export function addDevToolbox(base, manifest = {}) {
  const links = document.querySelector('.footer-links');
  if (!links) return;

  const tools = [
    ['bell', 'Test notifications', () => testNotifications(base)],
    ['meter', 'Test storage bar', () => testStorageBar()],
    ['alert', 'Test limit messages', () => testLimits(base, manifest.devLimits)],
    ['loading', 'Test loader', () => testLoader()]
  ];

  const menu = el('div', { class: 'dev-menu', role: 'menu', hidden: true },
    el('div', { class: 'dev-menu-title' }, 'Dev tools'),
    tools.map(([icon, label, run]) => el('button', {
      type: 'button',
      class: 'dev-menu-item',
      role: 'menuitem',
      onclick: () => { setOpen(false); run(); }
    }, uiIcon(base, icon), el('span', {}, label))));

  const button = el('button', {
    type: 'button',
    class: 'footer-icon',
    'aria-label': 'Dev tools',
    title: 'Dev tools',
    'aria-haspopup': 'menu',
    'aria-expanded': 'false',
    onclick: () => setOpen(menu.hidden || menu.classList.contains('is-closing'))
  }, el('img', { src: `${base}_capsa/icons/footer/toolbox.svg`, width: 16, height: 16, alt: '', draggable: 'false' }));

  const root = el('div', { class: 'dev-toolbox' }, button, menu);
  links.prepend(root);

  let closeTimer = null;
  // Fades in when it opens and out when it closes, like the filter box.
  function setOpen(open) {
    clearTimeout(closeTimer);
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      menu.classList.remove('is-closing');
      menu.hidden = false;
      return;
    }
    if (menu.hidden) return;
    menu.classList.add('is-closing');
    closeTimer = setTimeout(() => {
      menu.hidden = true;
      menu.classList.remove('is-closing');
    }, 140);
  }

  document.addEventListener('click', (event) => {
    if (!root.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) setOpen(false);
  });
}
