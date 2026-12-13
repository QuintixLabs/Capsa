// ============================================================
// core/keyboard.js
// Keyboard shortcuts and the highlighted row.
// ============================================================

import { hrefFor } from './router.js';

export function createKeyboard({ app, base, router, selection, onSearch, onShortcuts, onCopy }) {
  let segments = [];
  let active = null;
  let pointer = null; // last real mouse position
  let resting = null; // where the mouse was when the arrow keys took over
  let usingKeyboard = false;
  let touching = false; // fingers don't hover, so they never highlight a row

  const rows = () => [...app.querySelectorAll('tbody tr.row')].filter((row) => !row.hidden);

  // ------------------------------------------------------------
  // Highlighted row
  // ------------------------------------------------------------

  function setActive(row, { scroll = false } = {}) {
    if (active !== row) {
      active?.classList.remove('is-active');
      active = row || null;
      active?.classList.add('is-active');
    }
    if (active && scroll) active.scrollIntoView({ block: 'nearest' });
  }

  function move(step) {
    const list = rows();
    if (!list.length) return;
    const at = list.indexOf(active);
    const next = at === -1
      ? (step > 0 ? 0 : list.length - 1)
      : (at + step + list.length) % list.length;
    setActive(list[next], { scroll: true });
  }

  function rowUnderPointer() {
    const row = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest('tbody tr.row');
    return row && app.contains(row) ? row : null;
  }

  // Highlight whatever row is under the mouse right now.
  function followPointer() {
    if (pointer && !usingKeyboard) setActive(rowUnderPointer());
  }

  // The arrow keys keep their place until the mouse really goes to another row.
  function mouseTakesOver() {
    const bumped = resting && Math.hypot(pointer.x - resting.x, pointer.y - resting.y) < 8;
    return !bumped && rowUnderPointer() !== null;
  }

  // Drop the Tab focus, so Enter opens the highlighted row.
  function startKeyboard() {
    usingKeyboard = true;
    resting = pointer;
    const focused = document.activeElement;
    if (focused && focused !== document.body && !focused.matches('input, textarea, select')) focused.blur();
  }

  function goUp() {
    if (segments.length) router.navigate(hrefFor(base, segments.slice(0, -1), true));
  }

  // ------------------------------------------------------------
  // Mouse
  // ------------------------------------------------------------

  document.addEventListener('pointerdown', (event) => {
    touching = event.pointerType === 'touch';
    if (!touching) return;
    pointer = null;
    usingKeyboard = false;
    setActive(null);
  });
  // Not mousemove: phones send a fake one after every tap.
  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    // Browsers sometimes send a mousemove without the mouse moving (after a scroll). Ignore those.
    if (pointer && pointer.x === event.clientX && pointer.y === event.clientY) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (usingKeyboard && !mouseTakesOver()) return;
    usingKeyboard = false;
    followPointer();
  });
  document.addEventListener('mouseleave', () => {
    pointer = null;
    if (!usingKeyboard) setActive(null);
  });
  window.addEventListener('scroll', followPointer, { passive: true });

  // ------------------------------------------------------------
  // Keys
  // ------------------------------------------------------------

  // A clicked button keeps the focus, and Space would press it again.
  document.addEventListener('click', (event) => {
    if (event.detail === 0) return; // pressed with the keyboard
    setTimeout(() => {
      const focused = document.activeElement;
      if (focused?.matches('button, a, input[type="checkbox"]') && !focused.closest('dialog')) focused.blur();
    });
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
    const target = event.target instanceof Element ? event.target : null;
    // Typing fields keep their keys.
    if (target?.closest('input:not([type="checkbox"]), textarea, select, [contenteditable]')) return;
    if (target?.matches('input[type="checkbox"]') && event.key === ' ') return;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      selection.selectAll();
      return;
    }
    // Ctrl/Cmd + Enter picks or unpicks the highlighted row, like Ctrl + click.
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && active) {
      event.preventDefault();
      selection.toggle(active);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // A focused button (like a sort header) keeps Enter and Space for itself.
    if (target?.closest('button') && (event.key === 'Enter' || event.key === ' ')) return;
    // These need a highlighted row. Without one, Enter keeps doing what it normally does.
    if (['Enter', 'ArrowRight', 'l', 'c', 'x'].includes(event.key) && !active) return;

    switch (event.key) {
      case 'ArrowDown': case 'j': startKeyboard(); move(1); break;
      case 'ArrowUp': case 'k': startKeyboard(); move(-1); break;
      case 'Home': startKeyboard(); setActive(rows()[0], { scroll: true }); break;
      case 'End': startKeyboard(); setActive(rows().at(-1), { scroll: true }); break;
      case 'Enter': case 'ArrowRight': case 'l': active.querySelector('a.name')?.click(); break;
      case 'ArrowLeft': case 'h': case 'Backspace': goUp(); break;
      case 'x': selection.toggle(active); break;
      case 'c': onCopy(active); break;
      case '/': onSearch(); break;
      case '?': onShortcuts(); break;
      case 'Escape':
        if (selection.size) selection.clear();
        else { usingKeyboard = false; setActive(null); }
        break;
      default: return;
    }
    event.preventDefault();
  });

  return {
    // The highlighted row, to come back to it later.
    activeName: () => active?.dataset.name ?? null,
    // After every render. selectName highlights that row.
    reset(newSegments, selectName) {
      segments = newSegments;
      setActive(null);
      const keep = selectName != null && rows().find((row) => row.dataset.name === selectName);
      if (keep && touching) {
        keep.scrollIntoView({ block: 'nearest' });
      } else if (keep) {
        usingKeyboard = true;
        resting = pointer;
        setActive(keep, { scroll: true });
      } else {
        followPointer();
      }
    },
    // After sorting or filtering.
    refresh() {
      if (active && (active.hidden || !active.isConnected)) setActive(null);
      followPointer();
    }
  };
}
