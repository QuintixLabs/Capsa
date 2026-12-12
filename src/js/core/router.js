// ============================================================
// core/router.js
// Opens folders without reloading the page.
// ============================================================

export function createRouter(base, onRoute) {
  function navigate(url) {
    if (url === location.pathname + location.search) return;
    history.pushState(null, '', url);
    onRoute({ startedAt: performance.now(), navigated: true, popped: false });
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-nav]');
    if (!link || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
  });

  window.addEventListener('popstate', () => onRoute({ startedAt: performance.now(), navigated: false, popped: true }));

  return {
    navigate,
    current() {
      const relative = location.pathname.startsWith(base) ? location.pathname.slice(base.length) : '';
      return {
        segments: relative.split('/').filter(Boolean).map(safeDecode),
        trailingSlash: relative === '' || relative.endsWith('/')
      };
    },
    replace(url) {
      history.replaceState(history.state, '', url);
    }
  };
}

export function hrefFor(base, segments, isFolder) {
  const path = segments.map(encodeURIComponent).join('/');
  return base + path + (isFolder && path ? '/' : '');
}

// Folders open in Capsa, files open in the browser.
export function openEntry(router, base, segments, isFolder, { newTab = false } = {}) {
  const href = hrefFor(base, segments, isFolder);
  if (newTab) window.open(href, '_blank', 'noopener');
  else if (isFolder) router.navigate(href);
  else location.href = href;
}

function safeDecode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
