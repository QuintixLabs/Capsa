// ============================================================
// windows/preview.js
// Quick look: shows a file without leaving the folder.
// ============================================================

import { el } from '../shared/dom.js';
import { icon, iconFor, iconUrl, uiIcon } from '../shared/icons.js';
import { formatBytes, formatDate } from '../shared/format.js';
import { copyUrl } from '../core/copy-link.js';
import { createModal } from './modal.js';

// Shown as text. Anything else that isn't an image, video, audio or PDF gets a download button.
const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'json', 'csv', 'tsv', 'log', 'xml', 'yml', 'yaml', 'toml', 'ini', 'cfg', 'conf', 'env',
  'js', 'mjs', 'cjs', 'ts', 'jsx', 'tsx', 'css', 'html', 'htm', 'sh', 'bat', 'ps1', 'py', 'lua', 'srt', 'vtt'
]);
const MAX_TEXT_BYTES = 512 * 1024;

// items: [{ node, url }]
export function createPreview({ base, onShow, onClose }) {
  const modal = createModal({ className: 'preview', labelledBy: 'preview-title', onClose: handleClose });
  let items = [];
  let index = 0;
  let saved = null; // the tab's title and icon from before

  const titleIcon = el('span', { class: 'preview-icon' });
  const title = el('h2', { id: 'preview-title', class: 'modal-title preview-title' });
  const meta = el('span', { class: 'preview-meta' });
  const counter = el('span', { class: 'preview-counter' });
  const prevButton = el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Previous file', title: 'Previous (←)', onclick: () => step(-1) }, uiIcon(base, 'chevron-left'));
  const nextButton = el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Next file', title: 'Next (→)', onclick: () => step(1) }, uiIcon(base, 'chevron-right'));
  const download = el('a', { class: 'icon-button', 'aria-label': 'Download', title: 'Download' }, uiIcon(base, 'download'));
  const original = el('a', { class: 'icon-button', target: '_blank', rel: 'noreferrer', 'aria-label': 'Open original', title: 'Open original' }, uiIcon(base, 'external'));
  const copy = el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Copy link', title: 'Copy link (c)', onclick: copyCurrent }, uiIcon(base, 'copy'));
  const body = el('div', { class: 'preview-body' });

  modal.dialog.append(
    el('header', { class: 'modal-header preview-header' },
      el('div', { class: 'preview-heading' }, titleIcon, el('div', { class: 'preview-names' }, title, meta)),
      el('div', { class: 'preview-actions' },
        counter, prevButton, nextButton,
        el('span', { class: 'preview-divider', 'aria-hidden': 'true' }),
        copy, download, original,
        el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Close', title: 'Close (Esc)', onclick: modal.close }, uiIcon(base, 'close')))),
    body);

  modal.dialog.addEventListener('keydown', (event) => {
    // Let video and audio players keep their own keys.
    if (event.target.closest?.('video, audio')) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case 'ArrowLeft': step(-1); break;
      case 'ArrowRight': step(1); break;
      case 'c': copyCurrent(); break;
      case ' ': modal.close(); break;
      default: return;
    }
    event.preventDefault();
  });

  // ------------------------------------------------------------
  // Opening and closing
  // ------------------------------------------------------------

  function open(list, start) {
    items = list;
    index = start;
    if (!modal.isOpen()) {
      // Remember every tab icon (the page has an .ico and an .svg) to put them back later.
      const icons = [...document.querySelectorAll('link[rel="icon"]')];
      saved = { title: document.title, icons: icons.map((link) => [link, link.getAttribute('href'), link.getAttribute('type'), link.getAttribute('sizes')]) };
      modal.open();
    }
    show();
  }

  function show() {
    const { node, url } = items[index];
    titleIcon.replaceChildren(icon(base, node));
    title.textContent = node.name;
    meta.textContent = `${formatBytes(node.size)} · ${formatDate(node.modified)}`;
    counter.textContent = items.length > 1 ? `${index + 1} of ${items.length}` : '';
    prevButton.hidden = nextButton.hidden = items.length < 2;
    download.href = url;
    download.setAttribute('download', node.name);
    original.href = url;
    body.replaceChildren(renderContent(node, url));

    document.title = node.name;
    setFavicon(iconUrl(base, iconFor(node)));
    onShow?.(node);
  }

  function step(direction) {
    if (items.length < 2) return;
    index = (index + direction + items.length) % items.length;
    show();
  }

  function copyCurrent() {
    const { node, url } = items[index];
    copyUrl(url, node.name, iconUrl(base, iconFor(node)));
  }

  function handleClose() {
    body.replaceChildren(); // stops any video or audio
    if (saved) {
      document.title = saved.title;
      for (const [link, href, type, sizes] of saved.icons) {
        link.setAttribute('href', href);
        if (type) link.setAttribute('type', type); else link.removeAttribute('type');
        if (sizes) link.setAttribute('sizes', sizes); else link.removeAttribute('sizes');
      }
    }
    onClose?.();
  }

  // ------------------------------------------------------------
  // File content
  // ------------------------------------------------------------

  function renderContent(node, url) {
    const kind = iconFor(node);
    const ext = node.name.split('.').pop().toLowerCase();

    if (kind === 'image') {
      const img = el('img', { class: 'preview-media', src: url, alt: node.name });
      img.addEventListener('error', () => img.replaceWith(noPreview(node, url, "This image couldn't be shown.")));
      return img;
    }
    if (kind === 'video') return el('video', { class: 'preview-media', src: url, controls: true, autoplay: true, playsinline: true });
    if (kind === 'audio') return el('div', { class: 'preview-audio' }, icon(base, node), el('audio', { src: url, controls: true, autoplay: true }));
    if (ext === 'pdf') return el('iframe', { class: 'preview-frame', src: url, title: node.name });
    if (TEXT_EXTENSIONS.has(ext)) return renderText(node, url);
    return noPreview(node, url, 'No preview for this kind of file.');
  }

  function renderText(node, url) {
    if (node.size > MAX_TEXT_BYTES) return noPreview(node, url, 'This file is too big to preview.');
    const pre = el('pre', { class: 'preview-text' }, 'Loading...');
    fetch(url)
      .then((response) => (response.ok ? response.text() : Promise.reject()))
      .then((text) => { pre.textContent = text || '(empty file)'; })
      .catch(() => pre.replaceWith(noPreview(node, url, "This file couldn't be loaded.")));
    return pre;
  }

  function noPreview(node, url, message) {
    return el('div', { class: 'preview-empty' },
      icon(base, node),
      el('p', {}, message),
      el('a', { class: 'button', href: url, download: node.name }, 'Download'));
  }

  return { open, close: modal.close, isOpen: modal.isOpen };
}

// While a file is open in quick look, every tab icon shows that file's type.
function setFavicon(href) {
  for (const link of document.querySelectorAll('link[rel="icon"]')) {
    link.setAttribute('href', href);
    link.setAttribute('type', 'image/svg+xml');
    link.removeAttribute('sizes');
  }
}
