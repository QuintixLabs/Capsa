// ============================================================
// core/selection.js
// Picking several files and folders.
// ============================================================

// Each row carries row.capsaItem = { node, parentSegments }.
const LONG_PRESS_MS = 450;

export function createSelection({ onChange }) {
  let selected = new Set();
  let anchor = null;
  let getRows = () => [];

  // ------------------------------------------------------------
  // Picking
  // ------------------------------------------------------------

  function bind(rowsGetter) {
    selected = new Set();
    anchor = null;
    getRows = rowsGetter;
    emit();
  }

  function set(row, on) {
    if (!row || row.dataset.parent !== undefined) return;
    if (on) selected.add(row);
    else selected.delete(row);
    row.classList.toggle('is-selected', on);
    row.setAttribute('aria-selected', String(on));
    const box = row.querySelector('.row-check');
    if (box) box.checked = on;
  }

  function toggle(row) {
    set(row, !selected.has(row));
    anchor = row;
    emit();
  }

  function range(row) {
    const rows = getRows();
    const from = rows.indexOf(anchor);
    const to = rows.indexOf(row);
    if (from === -1 || to === -1) return toggle(row);
    const [start, end] = from < to ? [from, to] : [to, from];
    for (let i = start; i <= end; i++) set(rows[i], true);
    emit();
  }

  function selectAll() {
    for (const row of getRows()) set(row, true);
    emit();
  }

  function clear() {
    for (const row of selected) set(row, false);
    selected.clear();
    emit();
  }

  function toggleAll() {
    const rows = getRows();
    if (rows.length && rows.every((row) => selected.has(row))) clear();
    else selectAll();
  }

  function items() {
    return getRows().filter((row) => selected.has(row)).map((row) => row.capsaItem);
  }

  function emit() {
    // Rows that were re-drawn don't count anymore.
    for (const row of selected) if (!row.isConnected) selected.delete(row);
    const shown = getRows();
    const count = shown.filter((row) => selected.has(row)).length;
    document.body.classList.toggle('is-picking', selected.size > 0);
    onChange?.({ items: items(), all: shown.length > 0 && count === shown.length, some: count > 0 });
  }

  // ------------------------------------------------------------
  // Clicks and long-press
  // ------------------------------------------------------------

  function attach(table) {
    let pressTimer = null;
    let pressStart = null;
    let skipClick = false;
    let suppressClicksUntil = 0; // the click that ends a drag shouldn't open anything

    // No text selection on Ctrl or Shift + click.
    table.addEventListener('mousedown', (event) => {
      if ((event.ctrlKey || event.metaKey || event.shiftKey) && event.target.closest('tbody tr.row')) event.preventDefault();
    });

    const slide = attachDrag(table, () => { suppressClicksUntil = performance.now() + 80; });

    table.addEventListener('click', (event) => {
      if (performance.now() < suppressClicksUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const row = event.target.closest('tr.row');
      if (!row || row.dataset.parent !== undefined) return;

      if (event.target.closest('.row-check')) {
        // Not preventDefault: that would put the old tick back.
        event.stopPropagation();
        if (event.shiftKey) range(row);
        else toggle(row);
        return;
      }
      if (event.target.closest('button')) return;

      const pick = skipClick || event.ctrlKey || event.metaKey || event.shiftKey
        // Once something is picked, clicks keep picking. Enter (detail 0) still opens.
        || (selected.size > 0 && event.detail > 0);
      if (!pick) return;
      event.preventDefault();
      event.stopPropagation();
      if (skipClick) skipClick = false;
      else if (event.shiftKey) range(row);
      else toggle(row);
    }, true);

    table.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      skipClick = false;
      const row = event.target.closest('tr.row');
      if (!row || row.dataset.parent !== undefined || event.target.closest('.row-check, button')) return;
      pressStart = { x: event.clientX, y: event.clientY };
      pressTimer = setTimeout(() => {
        skipClick = true; // the tap that ends this long-press shouldn't also open the row
        slide(row, pressStart);
        toggle(row);
        navigator.vibrate?.(10);
      }, LONG_PRESS_MS);
    });
    const cancel = () => clearTimeout(pressTimer);
    table.addEventListener('pointerup', cancel);
    table.addEventListener('pointercancel', cancel);
    table.addEventListener('pointermove', (event) => {
      if (pressStart && Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > 10) cancel();
    });
    // No "copy link / open in new tab" menu after a long-press that picked something.
    table.addEventListener('contextmenu', (event) => {
      if (skipClick) event.preventDefault();
    });
  }

  // ------------------------------------------------------------
  // Drag to pick
  // ------------------------------------------------------------

  // Ctrl + drag, or a drag that starts on a checkbox. On phones: hold a row, then slide.
  function attachDrag(table, onDragEnd) {
    const EDGE = 48; // px from the top/bottom of the window where it starts scrolling
    let drag = null;
    let scrollFrame = null;

    table.addEventListener('mousedown', (event) => {
      if (event.button !== 0 || event.shiftKey) return;
      const row = event.target.closest('tbody tr.row');
      if (!row || row.dataset.parent !== undefined || event.target.closest('button')) return;
      const fromCheckbox = Boolean(event.target.closest('.row-check'));
      if (!fromCheckbox && !(event.ctrlKey || event.metaKey)) return; // plain drags stay plain
      // No text highlighting or link dragging while sweeping over rows. Clicks still work.
      event.preventDefault();
      begin(row, { x: event.clientX, y: event.clientY });
    });

    function begin(row, pointer, touch = false) {
      const rows = getRows();
      drag = {
        start: row,
        rows,
        on: !selected.has(row),
        before: new Map(rows.map((r) => [r, selected.has(r)])),
        started: false,
        touch,
        pointer
      };
    }

    function sweepTo(hit) {
      const row = hit?.row;
      if (!drag || !row || !drag.rows.includes(row)) return;
      if (!drag.started) {
        if (row === drag.start) return;
        drag.started = true;
        document.body.classList.add('is-drag-picking');
      }
      // From the starting row to the mouse. Moving off the starting row undoes it.
      const a = drag.rows.indexOf(drag.start);
      const b = drag.rows.indexOf(row);
      const [lo, hi] = a < b ? [a, b] : [b, a];
      const none = hit.off && row === drag.start && !drag.touch;
      drag.rows.forEach((r, i) => set(r, !none && i >= lo && i <= hi ? drag.on : drag.before.get(r)));
      drag.current = row;
      anchor = row;
      emit();
    }

    // The row at the height of the mouse, even next to the table.
    function rowAt({ x, y }) {
      const rows = drag.rows.filter((r) => r.isConnected && !r.hidden);
      if (!rows.length) return null;
      let row = rows[rows.length - 1];
      if (y < rows[0].getBoundingClientRect().top) row = rows[0];
      else for (const r of rows) if (y < r.getBoundingClientRect().bottom) { row = r; break; }
      const under = document.elementFromPoint(x, y)?.closest('tbody tr.row');
      return { row, off: under !== row };
    }

    // Near the top or bottom edge, keep scrolling (faster the closer you are) and keep picking.
    function autoScroll() {
      scrollFrame = null;
      if (!drag?.started) return;
      const { y } = drag.pointer;
      const speed = y < EDGE ? -(EDGE - y) / 3 : y > innerHeight - EDGE ? (y - (innerHeight - EDGE)) / 3 : 0;
      if (!speed) return;
      window.scrollBy(0, speed);
      sweepTo(rowAt(drag.pointer));
      scrollFrame = requestAnimationFrame(autoScroll);
    }

    const onMove = (event) => {
      if (!table.isConnected) return finish(); // this folder is gone: clean up
      if (!drag) return;
      drag.pointer = { x: event.clientX, y: event.clientY };
      sweepTo(rowAt(drag.pointer));
      if (drag.started && !scrollFrame) scrollFrame = requestAnimationFrame(autoScroll);
    };
    const finish = () => {
      if (drag?.started) onDragEnd(); // what's picked on screen is what stays picked
      drag = null;
      document.body.classList.remove('is-drag-picking');
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      scrollFrame = null;
      // Each folder adds these page-wide listeners; drop them once the folder is left.
      if (!table.isConnected) {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', finish);
        window.removeEventListener('blur', finish);
      }
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', finish);
    window.addEventListener('blur', finish);

    // After holding a row, the finger picks instead of scrolling.
    table.addEventListener('touchmove', (event) => {
      if (!drag?.touch) return;
      event.preventDefault();
      onMove(event.touches[0]);
    }, { passive: false });
    table.addEventListener('touchend', finish);
    table.addEventListener('touchcancel', finish);
    // Phones can pick up a link you hold, like a file on a desktop.
    table.addEventListener('dragstart', (event) => {
      if (drag?.touch) event.preventDefault();
    });

    return (row, pointer) => begin(row, pointer, true);
  }

  return {
    bind,
    attach,
    toggle,
    toggleAll,
    selectAll,
    clear,
    items,
    get size() { return selected.size; }
  };
}
