// ============================================================
// core/copy-link.js
// Copies links.
// ============================================================

import { toast } from '../page/toast.js';

export function copyLink(row) {
  const link = row?.querySelector('a.name');
  if (!link) return;
  const isFolder = link.hasAttribute('data-nav');
  const name = row.dataset.name != null ? `${row.dataset.name}${isFolder ? '/' : ''}` : 'the parent folder';
  copyUrl(link.getAttribute('href'), name, row.querySelector('.name-cell img.icon')?.getAttribute('src'));
}

export async function copyUrl(href, name, icon = null) {
  const url = new URL(href, location.origin).href;
  try {
    await writeText(url);
    toast('Copied link to', { name, type: 'success', icon });
  } catch {
    toast("Couldn't copy the link. Your browser blocked it.", { type: 'error' });
  }
}

// The modern way needs HTTPS (or localhost). Plain HTTP sites get the old way.
async function writeText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);

  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.append(field);
  field.select();
  const ok = document.execCommand('copy');
  field.remove();
  if (!ok) throw new Error('copy failed');
}
