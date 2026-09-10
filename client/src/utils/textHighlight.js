function collectTextNodes(root) {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
      if (node.parentElement?.closest('mark.research-hl')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

function wrapSlice(nodes, from, to, className, dataset) {
  let offset = 0;
  nodes.forEach((node) => {
    const len = node.nodeValue.length;
    const start = Math.max(from - offset, 0);
    const end = Math.min(to - offset, len);
    if (end > start) {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      const mark = document.createElement('mark');
      mark.className = className;
      Object.entries(dataset || {}).forEach(([key, value]) => {
        if (value != null && value !== '') mark.dataset[key] = String(value);
      });
      try {
        range.surroundContents(mark);
      } catch {
        const extracted = range.extractContents();
        mark.appendChild(extracted);
        range.insertNode(mark);
      }
    }
    offset += len;
  });
}

/** Highlight the first occurrence of `phrase` inside a PDF.js text layer. */
export function highlightPhrase(root, phrase, className, dataset) {
  if (!root || !phrase) return false;
  const needle = String(phrase).replace(/\s+/g, ' ').trim();
  if (!needle) return false;
  const nodes = collectTextNodes(root);
  const full = nodes.map((n) => n.nodeValue).join('');
  let idx = full.indexOf(needle);
  if (idx === -1) {
    const compact = full.replace(/\s+/g, ' ');
    const compactIdx = compact.indexOf(needle);
    if (compactIdx === -1) return false;
    // Fall back to a looser match on the raw concatenation using the first 24 chars.
    const hint = needle.slice(0, 24);
    idx = full.indexOf(hint);
    if (idx === -1) return false;
    wrapSlice(nodes, idx, Math.min(idx + needle.length, full.length), className, dataset);
    return true;
  }
  wrapSlice(nodes, idx, idx + needle.length, className, dataset);
  return true;
}

export function clearHighlights(root) {
  if (!root) return;
  root.querySelectorAll('mark.research-hl').forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  });
}
