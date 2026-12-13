// ============================================================
// shared/icons.js
// Picks the right icon for each file.
// ============================================================

// The build makes this file from src/assets/icons/.
import ICONS from './icon-list.js';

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

// Pass an icon name, or a file or folder.
export function icon(nameOrNode) {
  return drawIcon(`general/${typeof nameOrNode === 'string' ? nameOrNode : iconFor(nameOrNode)}`, 15);
}

// Icons for buttons, from icons/ui/.
export function uiIcon(name) {
  return drawIcon(`ui/${name}`, 14);
}

// Part of the page itself, so icons never show up later than the text.
const ready = new Map();

export function drawIcon(name, size) {
  if (!ready.has(name)) {
    const holder = document.createElement('template');
    holder.innerHTML = ICONS[name];
    ready.set(name, holder.content.firstElementChild);
  }
  const svg = ready.get(name).cloneNode(true);
  svg.setAttribute('class', 'icon');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  return svg;
}
