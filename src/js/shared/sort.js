// ============================================================
// shared/sort.js
// Sorts the list and remembers how.
// ============================================================

import { load, save } from './settings.js';

export const SORT_KEYS = ['name', 'size', 'modified'];

// The order each column starts with.
const FIRST_DIRECTION = { name: 'asc', size: 'desc', modified: 'desc' };
const DEFAULT_SORT = { key: 'name', dir: 'asc' };

export function loadSort() {
  const saved = load('sort', DEFAULT_SORT);
  const valid = SORT_KEYS.includes(saved?.key) && (saved.dir === 'asc' || saved.dir === 'desc');
  return valid ? saved : DEFAULT_SORT;
}

// Same column: flip the order. Another column: start fresh.
export function nextSort(current, key) {
  const next = current.key === key
    ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
    : { key, dir: FIRST_DIRECTION[key] };
  save('sort', next);
  return next;
}

// Folders always stay above files.
export function compareNodes({ key, dir }) {
  const flip = dir === 'asc' ? 1 : -1;
  return (a, b) => {
    const aFolder = Boolean(a.children);
    const bFolder = Boolean(b.children);
    if (aFolder !== bFolder) return aFolder ? -1 : 1;

    const byName = a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
    if (key === 'name') return byName * flip;
    return ((a[key] || 0) - (b[key] || 0)) * flip || byName;
  };
}
