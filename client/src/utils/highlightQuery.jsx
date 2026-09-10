function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function highlightQuery(text, query) {
  const source = String(text || '');
  if (!source) return source;
  const terms = String(query || '')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2);
  if (!terms.length) return source;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = source.split(pattern);
  return parts.map((part, i) => {
    const hit = terms.some((t) => t.toLowerCase() === part.toLowerCase());
    return hit ? (
      <mark key={`${part}-${i}`} className="research-mark">
        {part}
      </mark>
    ) : (
      part
    );
  });
}
