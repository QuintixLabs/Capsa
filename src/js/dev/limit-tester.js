// ============================================================
// dev/limit-tester.js
// Dev tool: shows what each host's build says at its limits.
// ============================================================

import { el } from '../shared/dom.js';
import { uiIcon } from '../shared/icons.js';
import { createModal } from '../windows/modal.js';

let modal = null;

export function testLimits(base, samples = []) {
  if (!modal) modal = build(base, samples);
  modal.open();
}

// Colored like the real log (scripts/shared/log.mjs): red stops, yellow warns, green is fine.
function logLine(line) {
  const tone = /^(Build failed:|\s+- )/.test(line) ? 'is-error'
    : line.startsWith('Heads up:') ? 'is-warning'
    : line.endsWith('all files fit') ? 'is-ok' : '';
  return el('span', { class: `limit-line ${tone}` }, line);
}

function build(base, samples) {
  const m = createModal({ className: 'limit-tester', labelledBy: 'limit-tester-title' });
  const hosts = [...new Set(samples.map((s) => s.host))];
  const body = el('div', { class: 'limit-cases' });
  const tabs = el('div', { class: 'limit-tabs', role: 'tablist' });

  function show(host) {
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.host === host)));
    body.replaceChildren(...samples.filter((s) => s.host === host).map((s) =>
      el('section', { class: 'limit-case' },
        el('div', { class: 'limit-case-head' },
          el('h3', {}, s.title),
          el('span', { class: `limit-result ${s.stops ? 'is-stop' : 'is-go'}` },
            uiIcon(base, s.stops ? 'alert' : 'check'),
            s.stops ? 'Deploy stops' : 'Deploy goes ahead')),
        el('pre', { class: 'limit-log' }, s.lines.map(logLine)))));
  }

  tabs.append(...hosts.map((host) => el('button', {
    type: 'button', class: 'limit-tab', role: 'tab', 'data-host': host, onclick: () => show(host)
  }, host)));

  m.dialog.append(
    el('header', { class: 'modal-header' },
      el('h2', { id: 'limit-tester-title', class: 'modal-title' }, 'What the build says at the limits'),
      el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Close', onclick: m.close }, uiIcon(base, 'close'))),
    tabs,
    el('p', { class: 'limit-note' },
      'This shows up in the host’s build log (and your terminal). When a deploy stops, your live site stays on the last version that worked.'),
    body);
  if (hosts.length) show(hosts[0]);
  return m;
}
