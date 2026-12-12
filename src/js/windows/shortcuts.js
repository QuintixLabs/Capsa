// ============================================================
// windows/shortcuts.js
// The keyboard shortcuts window.
// ============================================================

import { el } from '../shared/dom.js';
import { uiIcon } from '../shared/icons.js';
import { createModal } from './modal.js';

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = IS_MAC ? '⌘' : 'Ctrl';

// Only what people wouldn't guess.
const GROUPS = [
  ['Moving around', [
    [['↑', '↓', 'K', 'J'], 'Move through the list'],
    [['Home', 'End'], 'First or last item'],
    [['→', 'L', 'Enter'], 'Open'],
    [['←', 'H', 'Backspace'], 'Go up a folder']
  ]],
  ['Files and search', [
    [['Space'], 'Quick look at a file'],
    [['C'], 'Copy link'],
    [['/'], 'Search everywhere'],
    [['Tab'], 'Complete the path']
  ]],
  ['Picking files', [
    [[`${MOD} + click`, 'X'], 'Pick one'],
    [[`${MOD} + drag`], 'Pick by dragging'],
    [['Shift + click'], 'Pick everything in between'],
    [[`${MOD} + A`], 'Pick all'],
    [['Esc'], 'Unpick all']
  ]]
];

export function createShortcuts(base) {
  const modal = createModal({ className: 'shortcuts', labelledBy: 'shortcuts-title' });

  modal.dialog.append(
    el('header', { class: 'modal-header' },
      el('h2', { id: 'shortcuts-title', class: 'modal-title' }, 'Keyboard shortcuts'),
      el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Close', onclick: modal.close }, uiIcon(base, 'close'))),
    el('div', { class: 'shortcut-groups' },
      GROUPS.map(([title, shortcuts]) => el('section', { class: 'shortcut-group' },
        el('h3', { class: 'shortcut-group-title' }, title),
        el('dl', { class: 'shortcuts-list' },
          shortcuts.map(([keys, label]) => el('div', { class: 'shortcut' },
            el('dt', {}, label),
            el('dd', {}, keys.map((key) => el('kbd', {}, key))))))))));

  modal.dialog.addEventListener('keydown', (event) => {
    if (event.key === '?') modal.close();
  });

  return {
    toggle() {
      if (modal.isOpen()) modal.close();
      else modal.open();
    }
  };
}
