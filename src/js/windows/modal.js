// ============================================================
// windows/modal.js
// A pop-up window that fades in and out.
// ============================================================

import { el } from '../shared/dom.js';

export function createModal({ className, labelledBy, onClose }) {
  // The box itself takes focus when it opens (tabindex -1), so no button starts with a focus ring.
  const dialog = el('dialog', { class: `modal ${className}`, 'aria-labelledby': labelledBy, tabindex: -1 });
  let closing = false;

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  document.body.append(dialog);

  function open() {
    closing = false;
    dialog.classList.remove('is-closing');
    if (!dialog.open) {
      lockScroll(true);
      dialog.showModal();
      dialog.focus();
    }
  }

  // Fade out first, then really close.
  function close() {
    if (!dialog.open || closing) return;
    closing = true;
    dialog.classList.add('is-closing');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      closing = false;
      dialog.classList.remove('is-closing');
      dialog.close();
      lockScroll(false);
      onClose?.();
    };
    dialog.addEventListener('animationend', finish, { once: true });
    // If the animation never reports back (animations off, background tab), close anyway.
    setTimeout(finish, 250);
  }

  return { dialog, open, close, isOpen: () => dialog.open && !closing };
}

// The page behind stays put. Keeping the scrollbar's space stops it from jumping sideways.
function lockScroll(on) {
  const page = document.documentElement;
  if (on) page.classList.toggle('keep-scrollbar-space', window.innerWidth > page.clientWidth);
  page.classList.toggle('is-locked', on);
}
