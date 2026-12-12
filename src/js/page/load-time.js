// ============================================================
// page/load-time.js
// The time in the footer, like "59 ms".
// ============================================================

const target = document.getElementById('render-time');

export function showRenderTime(ms) {
  if (target) target.textContent = `${Math.max(1, Math.round(ms))} ms`;
}
