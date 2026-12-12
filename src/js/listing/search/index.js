// ============================================================
// listing/search/index.js
// Searches every file and folder, at any depth.
// ============================================================

export function buildSearchIndex(tree) {
  const entries = [];
  walk(tree, []);
  return entries;

  function walk(folder, parents) {
    for (const node of folder.children) {
      const segments = [...parents, node.name];
      entries.push({ node, segments, name: node.name.toLowerCase(), path: segments.join('/').toLowerCase() });
      if (node.children) walk(node, segments);
    }
  }
}

// Best matches first. A "/" in the search matches the whole path.
export function search(index, query, { here = [], limit = 8 } = {}) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const byPath = q.includes('/');
  const herePath = here.join('/').toLowerCase();
  const results = [];

  for (const entry of index) {
    const haystack = byPath ? entry.path : entry.name;
    const at = haystack.indexOf(byPath ? q.replace(/^\/+/, '') : q);
    if (at === -1) continue;

    let score = at === 0 ? 0 : /[\s._\-/]/.test(haystack[at - 1]) ? 1 : 2;
    const parentPath = entry.segments.slice(0, -1).join('/').toLowerCase();
    results.push({
      entry,
      at: byPath ? -1 : at,
      rank: [score, parentPath === herePath ? 0 : 1, entry.segments.length, entry.node.children ? 0 : 1, entry.name.length]
    });
  }

  results.sort((a, b) => compareRanks(a.rank, b.rank) || a.entry.name.localeCompare(b.entry.name));
  return results.slice(0, limit).map(({ entry, at }) => ({ ...entry, matchAt: at, matchLength: q.length }));
}

function compareRanks(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}
