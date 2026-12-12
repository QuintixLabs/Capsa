// ============================================================
// shared/dom.js
// A small helper to build page elements.
// ============================================================

// el('a', { href: '/' }, 'text', otherNode). Text is never read as HTML.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }

  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

// Only for text from capsa.config.json, which may contain links.
export function trustedHtml(tag, props, html) {
  const node = el(tag, props);
  node.innerHTML = html;
  return node;
}
