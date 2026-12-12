// ============================================================
// listing/view/selection-bar.js
// The bar at the bottom while files are picked.
// ============================================================

import { el } from '../../shared/dom.js';
import { uiIcon } from '../../shared/icons.js';
import { formatBytes, plural } from '../../shared/format.js';

export function createSelectionBar({ base, onDownload, onClear }) {
  const count = el('span', { class: 'selection-count' });
  const size = el('span', { class: 'selection-size' });
  const downloadLabel = el('span', {}, 'Download');
  const download = el('button', { type: 'button', class: 'text-button', onclick: () => onDownload() }, uiIcon(base, 'download'), downloadLabel);
  const bar = el('div', { class: 'selection-bar', role: 'region', 'aria-label': 'Picked files' },
    el('div', { class: 'selection-info' }, count, size),
    el('div', { class: 'selection-actions' },
      download,
      el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Clear', title: 'Clear (Esc)', onclick: () => onClear() }, uiIcon(base, 'close'))));
  document.body.append(bar);

  return {
    update({ items }) {
      const visible = items.length > 0;
      bar.classList.toggle('is-visible', visible);
      document.body.classList.toggle('has-selection-bar', visible);
      if (!visible) return;

      const bytes = items.reduce((sum, { node }) => sum + (node.size || 0), 0);
      count.textContent = `${plural(items.length, 'item')} picked`;
      size.textContent = formatBytes(bytes);
      downloadLabel.textContent = items.length === 1 && !items[0].node.children ? 'Download' : 'Download zip';
    },
    setBusy(busy) {
      download.disabled = busy;
    }
  };
}
