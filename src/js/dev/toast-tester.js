// ============================================================
// dev/toast-tester.js
// Dev tool: shows one of each message.
// ============================================================

import { toast } from '../page/toast.js';

export function testNotifications(base) {
  const folderIcon = `${base}_capsa/icons/general/folder.svg`;
  const steps = [
    () => toast('Copied link to', { name: 'demo/', type: 'success', icon: folderIcon }),
    () => toast('Downloading', { name: 'photos.zip', type: 'download' }),
    () => toast("Couldn't download noxygen.mp4 (HTTP 404).", { type: 'error' }),
    () => toast('Copied link to', { name: 'demo/', type: 'success', icon: folderIcon }), // a repeat: just pulses
    () => toast('Copied link to', {
      name: 'a-really-long-file-name-from-the-final-export-of-the-summer-trip-video.mp4',
      type: 'success',
      icon: `${base}_capsa/icons/general/video.svg`
    }),
    () => toast('This is a longer message, to see how a toast looks when its text has to wrap onto a second line.')
  ];
  steps.forEach((show, i) => setTimeout(show, i * 450));
}
