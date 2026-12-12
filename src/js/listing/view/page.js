// ============================================================
// listing/view/page.js
// Draws a folder: toolbar, file list and details.
// ============================================================

import { el, trustedHtml } from '../../shared/dom.js';
import { formatBytes, plural } from '../../shared/format.js';
import { iconFor } from '../../shared/icons.js';
import { loadSort, nextSort, compareNodes } from '../../shared/sort.js';
import { search } from '../search/index.js';
import { createSearchBox } from '../search/box.js';
import { createTypeFilter } from '../search/filter.js';
import { renderStorage } from './storage-bar.js';
import { createCrumbs } from './path.js';
import { COLUMNS, renderHeader, updateHeader, renderParentRow, renderRow, message, rememberPress, openRowOnClick } from './rows.js';

const MAX_OTHER_RESULTS = 30;

// ------------------------------------------------------------
// The folder page
// ------------------------------------------------------------

// files() returns this folder's files in the order shown.
export function renderListing(root, options) {
  const { folder, segments, site, base, router, index, host, totals, selection, onRowsChanged } = options;
  const folderCount = folder.children.filter((child) => child.children).length;
  const fileCount = folder.children.length - folderCount;
  const isRoot = segments.length === 0;
  let sort = loadSort();
  let sortedNodes = [];
  let query = '';

  const rowFor = new Map(folder.children.map((child) => [child, renderRow(child, segments, base)]));
  const rows = [...rowFor.values()];
  const parentRow = isRoot ? null : renderParentRow(segments, base);
  const noMatches = message('No matches.', { hidden: true });
  const emptyFolder = rows.length ? null : message('This folder is empty.');
  const tbody = el('tbody');
  const othersBody = el('tbody', { class: 'other-results' });
  const headers = [
    ...COLUMNS.map((column) => renderHeader(column, () => {
      sort = nextSort(sort, column.key);
      applySort();
    })),
    el('th', { class: 'col-actions' }, el('span', { class: 'visually-hidden' }, 'Copy link'))
  ];
  const table = el('table', { class: 'directory-table', onmousedown: rememberPress, onclick: openRowOnClick, 'aria-multiselectable': 'true' },
    el('thead', {}, el('tr', {}, headers)),
    tbody);
  selection.attach(table);

  const searchBox = createSearchBox({
    index,
    here: segments,
    base,
    router,
    onFilter: (text) => {
      query = text;
      applyFilter();
    }
  });
  const typeFilter = createTypeFilter({ base, counts: countKinds(folder), onChange: applyFilter });
  const intro = isRoot ? site.intro.map((line) => trustedHtml('p', { class: 'note' }, line)) : [];

  function applySort() {
    sortedNodes = [...folder.children].sort(compareNodes(sort));
    tbody.replaceChildren(...[parentRow, ...sortedNodes.map((child) => rowFor.get(child)), noMatches, emptyFolder].filter(Boolean));
    headers.forEach((th, i) => COLUMNS[i] && updateHeader(th, COLUMNS[i].key, sort));
    onRowsChanged?.();
  }

  // Search and type filter together. Matches in other folders go below.
  function applyFilter() {
    const kinds = typeFilter?.active ?? new Set();
    const kindOk = (node) => kinds.size === 0 || kinds.has(iconFor(node));
    const { inThisFolder, leaf, active } = parseQuery(query, segments);

    let visible = 0;
    for (const [node, row] of rowFor) {
      const match = (!active || (inThisFolder && row.dataset.search.includes(leaf))) && kindOk(node);
      row.hidden = !match;
      if (match) visible++;
    }

    const herePath = segments.join('/');
    const others = active
      ? search(index, query, { here: segments, limit: MAX_OTHER_RESULTS * 3 })
          .filter((result) => result.segments.slice(0, -1).join('/') !== herePath && kindOk(result.node))
          .slice(0, MAX_OTHER_RESULTS)
      : [];

    if (others.length) {
      othersBody.replaceChildren(
        ...others.map((result) => renderRow(result.node, result.segments.slice(0, -1), base, { showPath: true })));
      table.append(othersBody);
    } else {
      othersBody.remove();
    }

    noMatches.hidden = (!active && kinds.size === 0) || visible > 0 || others.length > 0;
    onRowsChanged?.();
  }

  const stats = [plural(folderCount, 'folder'), plural(fileCount, 'file'), folder.size ? formatBytes(folder.size) : null]
    .filter(Boolean).join(' · ');
  // Top right, next to Filter: ticks everything shown, or clears it.
  const selectAll = rows.length
    ? el('label', { class: 'tool-button select-all', title: `${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'}+A` },
        el('input', { type: 'checkbox', id: 'select-all', class: 'check', 'aria-label': 'Select all' }),
        el('span', {}, 'Select all'))
    : null;
  // Not preventDefault: a canceled click would put the old tick back. main.js sets the real state.
  selectAll?.querySelector('input').addEventListener('click', () => selection.toggleAll());

  const crumbs = createCrumbs(segments, base);
  root.replaceChildren(
    crumbs.element,
    ...intro,
    el('div', { class: 'toolbar' },
      searchBox.element,
      el('div', { class: 'toolbar-actions' }, typeFilter?.element, selectAll)),
    table,
    el('div', { class: 'listing-summary' },
      el('p', { class: 'listing-stats' }, stats),
      renderStorage(host, { ...totals, ...folderCounts(folder, segments) }, base))
  );
  crumbs.fit(); // needs to be on the page to measure what fits
  applySort();
  // Every visible row you can pick, top to bottom (this folder, then other folders).
  selection.bind(() => [...table.querySelectorAll('tbody tr.row:not([data-parent])')].filter((row) => !row.hidden));

  return {
    searchBox,
    files: () => sortedNodes.filter((node) => !node.children)
  };
}

// ------------------------------------------------------------
// Counting and searching
// ------------------------------------------------------------

// Your files in this folder, and the ones Capsa adds to it.
function folderCounts(folder, segments) {
  const files = folder.children.filter((child) => !child.children);
  const has = (name) => files.some((file) => file.name === name);
  let own = has('index.html') ? 0 : 1;
  if (segments.length === 0) own += 2 + (has('favicon.ico') ? 0 : 1);
  return { folderFiles: files.length, ownFolderFiles: own };
}

function countKinds(folder) {
  const counts = {};
  for (const node of folder.children) {
    const kind = iconFor(node);
    counts[kind] = (counts[kind] || 0) + 1;
  }
  return counts;
}

// A search can be a name or a path, like "uploads/status/nox".
function parseQuery(query, segments) {
  const q = query.trim().toLowerCase().replace(/^\/+/, '');
  if (!q) return { active: false, inThisFolder: true, leaf: '' };
  const cut = q.lastIndexOf('/');
  if (cut === -1) return { active: true, inThisFolder: true, leaf: q };
  return {
    active: true,
    inThisFolder: q.slice(0, cut) === segments.join('/').toLowerCase(),
    leaf: q.slice(cut + 1)
  };
}
