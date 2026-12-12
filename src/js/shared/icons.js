// ============================================================
// shared/icons.js
// Picks the right icon for each file.
// ============================================================

import { el } from './dom.js';

// Only picks the icon. Every file type can be uploaded.
const KINDS = {
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'heic', 'heif', 'bmp', 'tiff', 'svg', 'ico'],
  video: ['mp4', 'webm', 'mov', 'mkv', 'm4v', 'avi', 'flv'],
  audio: ['mp3', 'flac', 'wav', 'aac', 'm4a', 'ogg', 'opus'],
  archive: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz']
};

const KIND_BY_EXTENSION = new Map(
  Object.entries(KINDS).flatMap(([kind, extensions]) => extensions.map((ext) => [ext, kind]))
);

export function iconFor(node) {
  if (node.children) return 'folder';
  const dot = node.name.lastIndexOf('.');
  const ext = dot > 0 ? node.name.slice(dot + 1).toLowerCase() : '';
  return KIND_BY_EXTENSION.get(ext) || 'file';
}

export function iconUrl(base, name) {
  return `${base}_capsa/icons/general/${name}.svg`;
}

// Pass an icon name, or a file or folder.
export function icon(base, nameOrNode) {
  const name = typeof nameOrNode === 'string' ? nameOrNode : iconFor(nameOrNode);
  return image(iconUrl(base, name), 15);
}

// Icons for buttons, from icons/ui/.
export function uiIcon(base, name) {
  return image(`${base}_capsa/icons/ui/${name}.svg`, 14);
}

function image(src, size) {
  return el('img', { class: 'icon', src, width: size, height: size, alt: '', draggable: 'false', 'aria-hidden': 'true' });
}
