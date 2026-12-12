// ============================================================
// shared/settings.js
// Remembers settings in the browser.
// ============================================================

const PREFIX = 'capsa:';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked. Not worth bothering anyone about.
  }
}
