// ============================================================
// dev/toast-tester.js
// Dev tool: shows one of each message.
// ============================================================

import { toast } from '../page/toast.js';
import { icon } from '../shared/icons.js';

export function testNotifications() {
  const steps = [
    () => toast('Copied link to', { name: 'demo/', type: 'success', icon: icon('folder') }),
    () => toast('Downloading', { name: 'photos.zip', type: 'download' }),
    () => toast("Couldn't download noxygen.mp4 (HTTP 404).", { type: 'error' }),
    () => toast('Copied link to', { name: 'demo/', type: 'success', icon: icon('folder') }), // a repeat: just pulses
    () => toast('Copied link to', {
      name: 'a-really-long-file-name-from-the-final-export-of-the-summer-trip-video.mp4',
      type: 'success',
      icon: icon('video')
    }),
    () => toast('This is a longer message, to see how a toast looks when its text has to wrap onto a second line.')
  ];
  steps.forEach((show, i) => setTimeout(show, i * 450));
}
