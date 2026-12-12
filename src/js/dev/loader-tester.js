// ============================================================
// dev/loader-tester.js
// Dev tool: shows the loader for 3 seconds, then loads the page.
// ============================================================

export async function testLoader() {
  // The list has replaced the loader by now, so take a fresh one from the page.
  const html = await (await fetch(location.href)).text();
  const loader = new DOMParser().parseFromString(html, 'text/html').querySelector('.loader');
  if (!loader) return;
  window.scrollTo(0, 0);
  document.getElementById('app').replaceChildren(document.importNode(loader, true));
  setTimeout(() => location.reload(), 3000);
}
