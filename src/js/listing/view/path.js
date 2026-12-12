// ============================================================
// listing/view/path.js
// The "Index of /uploads/status/" title.
// ============================================================

import { el } from '../../shared/dom.js';
import { icon } from '../../shared/icons.js';
import { hrefFor } from '../../core/router.js';

// Call fit() once the title is on the page.
export function createCrumbs(segments, base) {
  const trail = el('span', { class: 'crumbs' });
  const menu = el('div', { class: 'crumbs-menu', role: 'menu', hidden: true });
  const title = el('h1', { class: 'title path-title' }, el('span', { class: 'title-lead' }, 'Index of'), trail, menu);

  let menuButton = null;
  let closeTimer = null;

  // ------------------------------------------------------------
  // Drawing the path
  // ------------------------------------------------------------

  // Cut in JS, so the "…" sits right next to the slash.
  const canvas = document.createElement('canvas').getContext('2d');
  let font = '';
  let rem = 16;
  function shorten(name, current) {
    const maxPx = (current ? 20 : 14) * rem;
    canvas.font = font;
    if (canvas.measureText(name).width <= maxPx) return name;
    let lo = 1;
    let hi = name.length;
    while (lo < hi) { // longest start of the name that still fits with "…"
      const mid = Math.ceil((lo + hi) / 2);
      if (canvas.measureText(`${name.slice(0, mid).trimEnd()}…`).width <= maxPx) lo = mid;
      else hi = mid - 1;
    }
    return `${name.slice(0, lo).trimEnd()}…`;
  }

  const link = (upTo, label, current = false) => {
    if (upTo === 0) return el('a', { class: 'crumb crumb-root', href: base, 'data-nav': true }, '/');
    const text = shorten(label, current);
    return current
      ? el('span', { class: 'crumb is-current', 'aria-current': 'page' }, text)
      : el('a', { class: 'crumb', href: hrefFor(base, segments.slice(0, upTo), true), 'data-nav': true, 'aria-label': text === label ? null : label }, text);
  };
  const sep = () => el('span', { class: 'crumb-sep', 'aria-hidden': 'true' }, '/');

  // shown: indexes of segments to show; anything missing in the middle becomes "…".
  function draw(shown) {
    const parts = [link(0, '/')];
    let hidden = [];
    let last = -1;
    for (const i of shown) {
      if (i > last + 1) {
        hidden = segments.slice(last + 1, i).map((name, k) => ({ name, upTo: last + 2 + k }));
        menuButton = el('button', { type: 'button', class: 'crumb crumb-more', 'aria-label': `Show ${hidden.length} hidden folders`, 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: toggleMenu }, '…');
        parts.push(menuButton, sep());
      }
      parts.push(link(i + 1, segments[i], i === segments.length - 1));
      parts.push(sep());
      last = i;
    }
    trail.replaceChildren(...parts);
    menu.replaceChildren(...hidden.map(({ name, upTo }) =>
      el('a', { class: 'crumbs-menu-item', role: 'menuitem', href: hrefFor(base, segments.slice(0, upTo), true), 'data-nav': true, onclick: () => setOpen(false) },
        icon(base, 'folder'), el('span', {}, name))));
    if (!hidden.length) menuButton = null;
  }

  // ------------------------------------------------------------
  // Fitting on one line
  // ------------------------------------------------------------

  const all = segments.map((_, i) => i);
  const n = segments.length;
  const layouts = [all];
  if (n >= 4) layouts.push([0, n - 2, n - 1]);
  if (n >= 2) layouts.push([n - 1]);

  // Uses the longest version that fits on one line.
  function fit() {
    setOpen(false, true);
    const style = getComputedStyle(trail);
    font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    trail.classList.add('is-measuring');
    try {
      for (const layout of layouts) {
        draw(layout);
        if (trail.scrollWidth <= trail.clientWidth + 1) return;
      }
    } finally {
      trail.classList.remove('is-measuring');
    }
  }

  // ------------------------------------------------------------
  // Folder menu
  // ------------------------------------------------------------

  function toggleMenu(event) {
    event.stopPropagation();
    setOpen(menu.hidden || menu.classList.contains('is-closing'));
  }

  // The menu opens under the "…", with a gap, so it never covers the hovered part.
  function setOpen(open, instant = false) {
    clearTimeout(closeTimer);
    menuButton?.setAttribute('aria-expanded', String(open));
    if (open && menuButton) {
      const left = menuButton.getBoundingClientRect().left - title.getBoundingClientRect().left;
      menu.style.left = `${Math.max(0, left - 6)}px`;
      menu.classList.remove('is-closing');
      menu.hidden = false;
      return;
    }
    if (menu.hidden) return;
    if (instant) { menu.hidden = true; return; }
    menu.classList.add('is-closing');
    closeTimer = setTimeout(() => {
      menu.hidden = true;
      menu.classList.remove('is-closing');
    }, 140);
  }

  const onDocClick = (event) => {
    if (!title.isConnected) return document.removeEventListener('click', onDocClick);
    if (!menu.contains(event.target)) setOpen(false);
  };
  const onKey = (event) => {
    if (!title.isConnected) return document.removeEventListener('keydown', onKey);
    if (event.key === 'Escape' && !menu.hidden) { event.stopPropagation(); setOpen(false); }
  };
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey, true);

  // Re-fit when the window or panel changes width (a short wait, so dragging the window is smooth).
  let timer = 0;
  let lastWidth = 0;
  const observer = new ResizeObserver(([entry]) => {
    if (!title.isConnected) return observer.disconnect();
    const width = Math.round(entry.contentRect.width);
    if (width === lastWidth) return;
    lastWidth = width;
    clearTimeout(timer);
    timer = setTimeout(fit, 60);
  });
  observer.observe(title);

  return { element: title, fit };
}
