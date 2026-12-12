// ============================================================
// core/file-list.js
// Loads the file list and finds things in it.
// ============================================================

export async function loadManifest(base) {
  const response = await fetch(`${base}_capsa/manifest.json`);
  if (!response.ok) throw new Error(`Could not load the file list (HTTP ${response.status}).`);
  return response.json();
}

// Returns the folder or file at a path, or null.
export function findNode(tree, segments) {
  let node = tree;
  for (const segment of segments) {
    node = node.children?.find((child) => child.name === segment);
    if (!node) return null;
  }
  return node;
}
