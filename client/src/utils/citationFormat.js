/**
 * Honest Indian legal citation strings from known metadata only.
 * Never invent a reporter citation (SCC, AIR, etc.) that was not supplied.
 */

function yearFrom(date) {
  if (!date) return '';
  const d = new Date(date);
  if (!Number.isNaN(d.getTime()) && d.getFullYear() > 1800) return String(d.getFullYear());
  const match = String(date).match(/\b((?:18|19|20)\d{2})\b/);
  return match ? match[1] : '';
}

function formatDatePart(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function clean(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

/** Case name (Court, date) — or a verified citation string if the provider supplied one. */
export function formatNeutralCitation(meta = {}) {
  const supplied = clean(meta.citation || meta.neutralCitation);
  if (supplied) return supplied;
  const title = clean(meta.title) || 'Untitled';
  const venue = [clean(meta.court), formatDatePart(meta.date) || yearFrom(meta.date)].filter(Boolean).join(', ');
  return venue ? `${title} (${venue})` : title;
}

export function formatSccStyle(meta = {}) {
  const supplied = clean(meta.sccCitation);
  if (supplied) return supplied;
  const year = meta.year || yearFrom(meta.date);
  if (clean(meta.reporter).toUpperCase() === 'SCC' && meta.volume && meta.page && year) {
    return `(${year}) ${meta.volume} SCC ${meta.page}`;
  }
  return null;
}

export function formatAirStyle(meta = {}) {
  const supplied = clean(meta.airCitation);
  if (supplied) return supplied;
  const year = meta.year || yearFrom(meta.date);
  if (clean(meta.reporter).toUpperCase() === 'AIR' && year && meta.page) {
    return clean(`AIR ${year} ${meta.airCourt || ''} ${meta.page}`);
  }
  return null;
}

export function getCitationFormats(meta = {}) {
  const formats = [{ id: 'neutral', label: 'Neutral', value: formatNeutralCitation(meta) }];
  const reported = clean(meta.citation || meta.neutralCitation);
  const scc = formatSccStyle(meta);
  const air = formatAirStyle(meta);
  if (scc && scc !== reported) formats.push({ id: 'scc', label: 'SCC', value: scc });
  if (air && air !== reported && air !== scc) formats.push({ id: 'air', label: 'AIR', value: air });
  return formats.filter((row) => row.value);
}

export function copyText(value) {
  const text = clean(value);
  if (!text) return Promise.reject(new Error('Nothing to copy'));
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  return Promise.reject(new Error('Clipboard is not available'));
}
