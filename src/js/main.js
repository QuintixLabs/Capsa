// ============================================================
// main.js
// Starts the page and connects all the parts.
// ============================================================

import { loadManifest, findNode } from './core/file-list.js';
import { createRouter, hrefFor } from './core/router.js';
import { createKeyboard } from './core/keyboard.js';
import { createSelection } from './core/selection.js';
import { buildSearchIndex } from './listing/search/index.js';
import { copyLink } from './core/copy-link.js';
import { listFiles, downloadZip, saveUrl } from './listing/download/start.js';
import { renderListing } from './listing/view/page.js';
import { renderNotFound, renderError } from './page/error-pages.js';
import { createShortcuts } from './windows/shortcuts.js';
import { createPreview } from './windows/preview.js';
import { createSelectionBar } from './listing/view/selection-bar.js';
import { showRenderTime } from './page/load-time.js';
import { toast, setToastBase } from './page/toast.js';

const base = document.querySelector('meta[name="capsa-base"]')?.content || '/';
const app = document.getElementById('app');
setToastBase(base);

let openedAt = 0; // when the last folder opened

start();

// Clicking fast through folders counts as a double-click, which would select text.
// Right after a folder opens, the mouse can be over anything.
document.addEventListener('mousedown', (event) => {
  if (event.detail < 2 || event.target.closest('input, dialog')) return;
  const justOpened = performance.now() - openedAt < 500;
  if (justOpened || event.target.closest('.directory-table, .path-title')) event.preventDefault();
});

async function start() {
  let manifest;
  try {
    manifest = await loadManifest(base);
  } catch (err) {
    renderError(app, err.message);
    showRenderTime(performance.now());
    return;
  }

  const { site, tree, host = null } = manifest;
  const index = buildSearchIndex(tree);
  const totals = { totalSize: tree.size, totalFiles: index.filter((entry) => !entry.node.children).length };
  const router = createRouter(base, render);
  const shortcuts = createShortcuts(base);
  const preview = createPreview({
    base,
    onShow: (node) => setFileParam(node.name),
    onClose: () => setFileParam(null)
  });
  const bar = createSelectionBar({ base, onDownload: downloadPicked, onClear: () => selection.clear() });
  if (manifest.dev) {
    // Loaded only here: normal builds don't have the dev/ folder.
    import('./dev/toolbox.js').then(({ addDevToolbox }) => addDevToolbox(base, manifest));
    // npm run dev: reload the tab after each new build.
    new EventSource(`${base}__capsa/reload`).onmessage = () => location.reload();
  }
  const selection = createSelection({
    onChange: (state) => {
      bar.update(state);
      // The select-all box: ticked when everything shown is picked, a dash when some are.
      const all = document.getElementById('select-all');
      if (all) {
        all.checked = state.all;
        all.indeterminate = state.some && !state.all;
      }
    }
  });

  let listing = null;
  let current = [];
  let previous = [];
  // Where you were in each folder (highlighted row and scroll), for Backspace / browser back.
  const spots = new Map();

  const keyboard = createKeyboard({
    app,
    base,
    router,
    selection,
    onSearch: () => listing?.searchBox.focus(),
    onShortcuts: () => shortcuts.toggle(),
    onCopy: copyLink,
    onPreview: (row) => {
      const item = row.capsaItem;
      if (!item || item.node.children) return false;
      openPreview(item.node, item.parentSegments);
      return true;
    }
  });
  document.getElementById('shortcuts-button')?.addEventListener('click', () => shortcuts.toggle());

  // First load counts from when the page started loading, so it includes fetching the list.
  render({ startedAt: 0, navigated: false, popped: false });

  // A link like /?q=cat opens with that search typed in.
  const query = new URLSearchParams(location.search).get('q');
  if (query && listing) listing.searchBox.fill(query);

  // ------------------------------------------------------------
  // Drawing a folder
  // ------------------------------------------------------------

  function render({ startedAt, navigated, popped }) {
    openedAt = performance.now();
    if (listing) spots.set(current.join('/'), { name: keyboard.activeName(), scrollY: window.scrollY });

    const { segments, trailingSlash } = router.current();
    const node = findNode(tree, segments);
    current = segments;
    if (navigated) window.scrollTo(0, 0);

    if (node?.children) {
      if (!trailingSlash) router.replace(hrefFor(base, segments, true) + location.search);
      document.title = segments.length ? `/${segments.join('/')}/ | ${site.title}` : site.title;
      listing = renderListing(app, { folder: node, segments, site, base, router, index, host, totals, selection, onRowsChanged: () => keyboard.refresh() });

      // Going back puts you where you were. Going up highlights the folder you came out of.
      const spot = popped ? spots.get(segments.join('/')) : null;
      keyboard.reset(segments, spot?.name ?? cameFrom(previous, segments));
      if (spot) window.scrollTo(0, spot.scrollY);
      openFileFromUrl();
    } else {
      listing = null;
      selection.bind(() => []);
      renderNotFound(app, { path: `/${segments.join('/')}`, base });
      document.title = `404 | ${site.title}`;
      keyboard.reset(segments);
    }

    previous = segments;
    showRenderTime(performance.now() - startedAt);
  }

  // ------------------------------------------------------------
  // Quick look
  // ------------------------------------------------------------

  // Quick look (Space). Steps through this folder's files with ← and →.
  function openPreview(node, parentSegments) {
    const inThisFolder = parentSegments.join('/') === current.join('/');
    const files = inThisFolder ? listing.files() : [node];
    const items = files.map((file) => ({ node: file, url: hrefFor(base, [...parentSegments, file.name], false) }));
    preview.open(items, Math.max(0, files.indexOf(node)));
  }

  // A shared link with ?file=name opens straight into the quick look.
  function openFileFromUrl() {
    const name = new URLSearchParams(location.search).get('file');
    if (!name) {
      if (preview.isOpen()) preview.close();
      return;
    }
    const node = listing.files().find((file) => file.name === name);
    if (node) openPreview(node, current);
    else setFileParam(null);
  }

  function setFileParam(name) {
    const url = new URL(location.href);
    if (name) url.searchParams.set('file', name);
    else url.searchParams.delete('file');
    router.replace(url.pathname + url.search);
  }

  function urlOf({ node, parentSegments }) {
    return hrefFor(base, [...parentSegments, node.name], Boolean(node.children));
  }

  // ------------------------------------------------------------
  // Downloading
  // ------------------------------------------------------------

  // One file downloads as itself, anything more as a zip.
  async function downloadPicked() {
    const items = selection.items();
    if (!items.length) return;

    if (items.length === 1 && !items[0].node.children) {
      saveUrl(urlOf(items[0]), items[0].node.name);
      return;
    }

    const entries = items.flatMap(({ node, parentSegments }) => (node.children
      ? listFiles(node, [node.name]).map(({ node: file, path }) => ({
          path, size: file.size, modified: file.modified,
          url: hrefFor(base, [...parentSegments, ...path], false)
        }))
      : [{ path: [node.name], size: node.size, modified: node.modified, url: hrefFor(base, [...parentSegments, node.name], false) }]));
    // One folder: its name. Otherwise the folder you're in, or the site's address at the top.
    const fileName = `${items.length === 1 ? items[0].node.name : current.at(-1) || location.hostname || site.title}.zip`;

    bar.setBusy(true);
    try {
      const how = await downloadZip(base, entries, { fileName });
      // No "see your downloads": the browser already shows it.
      toast(how === 'browser' ? 'Downloading' : 'Saved', { name: fileName, type: how === 'browser' ? 'download' : 'success' });
      selection.clear();
    } catch (err) {
      toast(err.message, { type: 'error' });
    } finally {
      bar.setBusy(false);
    }
  }
}

// Going up from /a/b/ to /a/ highlights b, so you can keep going with the keyboard.
function cameFrom(previous, segments) {
  const isParent = previous.length === segments.length + 1 && segments.every((s, i) => s === previous[i]);
  return isParent ? previous.at(-1) : undefined;
}
