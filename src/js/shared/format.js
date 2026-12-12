// ============================================================
// shared/format.js
// Turns sizes, dates and counts into text.
// ============================================================

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];
const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export function formatBytes(bytes) {
  if (bytes == null) return '-';
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < UNITS.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${unit === 0 ? Math.round(size) : size.toFixed(1)} ${UNITS[unit]}`;
}

export function formatDate(ms) {
  return ms ? dateFormatter.format(new Date(ms)) : '-';
}

export function plural(count, word) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}
