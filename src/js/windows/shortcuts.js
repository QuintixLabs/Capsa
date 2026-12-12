// ============================================================
// windows/shortcuts.js
// The keyboard shortcuts window.
// ============================================================

import { el } from '../shared/dom.js';
import { uiIcon } from '../shared/icons.js';
import { createModal } from './modal.js';

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = IS_MAC ? '⌘' : 'Ctrl';

const GROUPS = [
  ['Moving around', [
    [['↑', '↓'], 'Move through the list'],
    [['Home', 'End'], 'First or last item'],
    [['Enter'], 'Open'],
    [['←', 'Backspace'], 'Go up a folder'],
    [IS_MAC ? ['⌘', '['] : ['Alt', '←'], 'Back to where you were']
  ]],
  ['Picking files', [
    [[`${MOD} + click`], 'Pick one'],
    [['Click'], 'Pick more, once one is picked'],
    [[`${MOD} + drag`], 'Pick many'],
    [['Shift + click'], 'Pick a range'],
    [[MOD, 'Enter'], 'Pick the highlighted item'],
    [[MOD, 'A'], 'Pick everything'],
    [['Esc'], 'Unpick everything']
  ]],
  ['Files', [
    [['Space'], 'Quick look'],
    [['←', '→'], 'Previous or next, in quick look'],
    [['C'], 'Copy link']
  ]],
  ['Search', [
    [['/'], 'Search everywhere'],
    [['Tab'], 'Complete the path'],
    [['Esc'], 'Close search']
  ]],
  ['General', [
    [['?'], 'Show this list']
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
