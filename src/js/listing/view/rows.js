// ============================================================
// listing/view/rows.js
// The rows and column headers of the file list.
// ============================================================

import { el } from '../../shared/dom.js';
import { formatBytes, formatDate } from '../../shared/format.js';
import { icon, uiIcon } from '../../shared/icons.js';
import { hrefFor } from '../../core/router.js';
import { copyLink } from '../../core/copy-link.js';

export const COLUMNS = [
  { key: 'name', label: 'Name', className: 'col-name' },
  { key: 'size', label: 'Size', className: 'col-size' },
  { key: 'modified', label: 'Last Modified', className: 'col-date' }
];
const COLSPAN = COLUMNS.length + 1; // + the copy link column

export function renderHeader({ label, className }, onClick) {
  return el('th', { scope: 'col', class: className },
    el('button', { type: 'button', class: 'sort-button', onclick: onClick },
      label,
      el('span', { class: 'sort-arrow', 'aria-hidden': 'true' })));
}

export function updateHeader(th, key, sort) {
  const isSorted = sort.key === key;
  th.setAttribute('aria-sort', isSorted ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
  th.classList.toggle('is-sorted', isSorted);
  th.querySelector('.sort-arrow').textContent = isSorted ? (sort.dir === 'asc' ? '↑' : '↓') : '';
}

export function renderParentRow(segments, base) {
  return el('tr', { class: 'row', 'data-parent': true },
    nameCell(base, 'parent', false,
      el('a', { class: 'name', href: hrefFor(base, segments.slice(0, -1), true), 'data-nav': true }, '../')),
    el('td', { class: 'col-size' }, '-'),
    el('td', { class: 'col-date' }, ''),
    el('td', { class: 'col-actions' }));
}

// showPath adds the folder after the name.
export function renderRow(node, parentSegments, base, { showPath = false } = {}) {
  const isFolder = Boolean(node.children);
  const isEmpty = isFolder && node.children.length === 0;
  const href = hrefFor(base, [...parentSegments, node.name], isFolder);

  const row = el('tr', { class: 'row', 'aria-selected': 'false' },
    nameCell(base, node, true,
      el('a', { class: 'name', href, 'data-nav': isFolder }, isFolder ? `${node.name}/` : node.name),
      showPath ? folderLink(base, parentSegments) : null),
    el('td', { class: 'col-size' }, isEmpty ? '-' : formatBytes(node.size)),
    el('td', { class: 'col-date' }, formatDate(node.modified)),
    el('td', { class: 'col-actions' },
      el('button', {
        type: 'button',
        class: 'copy-button',
        title: 'Copy link (c)',
        'aria-label': `Copy link to ${node.name}`,
        onclick: () => copyLink(row)
      }, uiIcon(base, 'copy'))));
  row.dataset.name = node.name;
  row.dataset.search = node.name.toLowerCase();
  row.capsaItem = { node, parentSegments };
  return row;
}

// Search results: a link to the folder the file is in.
function folderLink(base, segments) {
  const path = `/${segments.map((s) => `${s}/`).join('')}`;
  return el('a', { class: 'name-path', href: hrefFor(base, segments, true), 'data-nav': true, title: `Go to ${path}` },
    el('span', {}, path));
}

export function message(text, { hidden = false } = {}) {
  return el('tr', { class: 'empty-row', hidden }, el('td', { colspan: COLSPAN }, text));
}

// Checkbox, icon and name. "../" has its arrow in the checkbox spot.
function nameCell(base, iconName, pickable, ...children) {
  return el('td', {},
    el('div', { class: 'name-cell' },
      pickable
        ? [el('input', { type: 'checkbox', class: 'check row-check', tabindex: -1, 'aria-label': 'Pick' }), icon(base, iconName)]
        : el('span', { class: 'check-spacer' }, icon(base, iconName)),
      children));
}

let press = null; // where the mouse went down

export function rememberPress(event) {
  press = { x: event.clientX, y: event.clientY };
}

// Clicking anywhere on a row opens it, like clicking its name.
export function openRowOnClick(event) {
  if (event.target.closest('a, button')) return;
  // Dragging over text selects it, so that doesn't open anything.
  const dragged = press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 4;
  if (dragged && getSelection()?.toString()) return;
  const link = event.target.closest('tr.row')?.querySelector('a.name');
  if (!link) return;
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}
