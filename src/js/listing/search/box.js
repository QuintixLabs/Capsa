// ============================================================
// listing/search/box.js
// The search box and its suggestions.
// ============================================================

import { el } from '../../shared/dom.js';
import { icon, uiIcon } from '../../shared/icons.js';
import { search } from './index.js';
import { openEntry } from '../../core/router.js';

export function createSearchBox({ index, here, base, router, onFilter }) {
  let results = [];
  let active = -1;

  const input = el('input', {
    class: 'search-input',
    type: 'search',
    placeholder: 'Search files...',
    spellcheck: 'false',
    autocomplete: 'off',
    role: 'combobox',
    'aria-label': 'Search files',
    'aria-autocomplete': 'list',
    'aria-controls': 'search-suggestions',
    'aria-expanded': 'false'
  });
  const list = el('ul', { id: 'search-suggestions', class: 'suggestions', role: 'listbox', hidden: true });
  // The X that clears the box. It takes the place of the "/" hint once you've typed something.
  const clearButton = el('button', {
    type: 'button',
    class: 'search-clear',
    'aria-label': 'Clear search',
    tabindex: -1,
    onmousedown: (event) => event.preventDefault(), // keep the focus in the box
    onclick: () => {
      input.value = '';
      update();
      input.focus();
    }
  }, uiIcon(base, 'close'));
  const root = el('div', { class: 'search' },
    el('span', { class: 'search-icon' }, uiIcon(base, 'search')), input, clearButton, list);

  input.addEventListener('input', update);
  input.addEventListener('focus', update);
  input.addEventListener('blur', close);
  input.addEventListener('keydown', onKeyDown);
  // Keep focus in the input while clicking a suggestion.
  list.addEventListener('mousedown', (event) => event.preventDefault());

  // ------------------------------------------------------------
  // Suggestions
  // ------------------------------------------------------------

  function update() {
    root.classList.toggle('has-text', input.value.length > 0);
    onFilter(input.value);
    results = search(index, input.value, { here });
    active = results.length ? 0 : -1;
    list.replaceChildren(...results.map(renderOption));
    setOpen(results.length > 0 && document.activeElement === input);
    setActive(active);
  }

  function renderOption(result, i) {
    const isFolder = Boolean(result.node.children);
    const parent = result.segments.slice(0, -1);
    return el('li', {
      id: `suggestion-${i}`,
      class: 'suggestion',
      role: 'option',
      onmousemove: () => active !== i && setActive(i),
      onclick: (event) => choose(i, { newTab: event.ctrlKey || event.metaKey })
    },
      icon(base, isFolder ? 'folder' : result.node),
      el('span', { class: 'suggestion-name' }, highlight(result), isFolder ? '/' : ''),
      el('span', { class: 'suggestion-path' }, parent.length ? `/${parent.join('/')}/` : '/'));
  }

  function highlight({ node, matchAt, matchLength }) {
    if (matchAt < 0) return node.name;
    return [
      node.name.slice(0, matchAt),
      el('mark', {}, node.name.slice(matchAt, matchAt + matchLength)),
      node.name.slice(matchAt + matchLength)
    ];
  }

  function setActive(i) {
    active = i;
    [...list.children].forEach((option, n) => {
      option.classList.toggle('is-active', n === i);
      option.setAttribute('aria-selected', String(n === i));
    });
    if (i >= 0) {
      input.setAttribute('aria-activedescendant', `suggestion-${i}`);
      list.children[i]?.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function choose(i, options) {
    const result = results[i];
    if (!result) return;
    clear();
    input.blur();
    openEntry(router, base, result.segments, Boolean(result.node.children), options);
  }

  // ------------------------------------------------------------
  // Keys
  // ------------------------------------------------------------

  function onKeyDown(event) {
    const count = results.length;
    switch (event.key) {
      case 'ArrowDown':
        if (count) setActive((active + 1) % count);
        break;
      case 'ArrowUp':
        if (count) setActive((active - 1 + count) % count);
        break;
      case 'Enter':
        if (active >= 0) choose(active, { newTab: event.ctrlKey || event.metaKey });
        break;
      case 'Tab':
        // Without a suggestion, Tab moves focus like normal.
        if (event.shiftKey || active < 0) return;
        complete(results[active]);
        break;
      case 'Escape':
        clear();
        input.blur();
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  // Tab fills in the path, like in a terminal.
  function complete(result) {
    const isFolder = Boolean(result.node.children);
    input.value = `${result.segments.join('/')}${isFolder ? '/' : ''}`;
    update();
  }

  function clear() {
    input.value = '';
    root.classList.remove('has-text');
    onFilter('');
    results = [];
    list.replaceChildren();
    close();
  }

  function close() {
    setOpen(false);
  }

  function setOpen(open) {
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
  }

  return {
    element: root,
    focus() {
      input.focus();
      input.select();
    },
    fill(query) {
      input.value = query;
      input.focus(); // the focus event runs update(), which shows the X
    }
  };
}
