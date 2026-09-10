/**
 * Licensed legal-research provider (Manupatra / SCC Online / Indian Kanoon Pro
 * or similar). Inactive until a licensing agreement exists and
 * RESEARCH_PROVIDER + RESEARCH_API_KEY + RESEARCH_BASE_URL are set.
 *
 * This module is a contract scaffold, not a working integration. HTTP paths
 * and JSON field names below are placeholders — confirm them against the
 * chosen vendor's API documentation before going live. See
 * docs/research-provider-setup.md. Do not scrape those sites.
 */

const { NotConfiguredError, ProviderError } = require('./errors');
const { pick, licensedGetJson } = require('./http');

function getActiveProviderName() {
  return String(process.env.RESEARCH_PROVIDER || '').toLowerCase().trim();
}

function isConfigured() {
  return Boolean(getActiveProviderName() && process.env.RESEARCH_API_KEY && process.env.RESEARCH_BASE_URL);
}

function getProviderInfo() {
  const provider = getActiveProviderName() || '';
  return {
    name: 'commercial-research',
    provider: provider || null,
    configured: isConfigured(),
    automated: isConfigured(),
    label: provider || 'Not licensed',
    message: isConfigured()
      ? null
      : 'Enhanced search, headnotes, and citation graphs are available with a research data subscription. Set RESEARCH_PROVIDER, RESEARCH_API_KEY, and RESEARCH_BASE_URL after a licensing agreement. See docs/research-provider-setup.md.',
  };
}

function requireConfigured() {
  const provider = getActiveProviderName();
  const key = process.env.RESEARCH_API_KEY;
  const base = process.env.RESEARCH_BASE_URL;
  if (!provider || !key || !base) {
    throw new NotConfiguredError(
      'Commercial research data is not licensed. Structured metadata, headnotes, and citator graphs stay off until RESEARCH_PROVIDER, RESEARCH_API_KEY, and RESEARCH_BASE_URL are set. See docs/research-provider-setup.md.'
    );
  }
  return { provider, key, base };
}

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const rows = payload.results || payload.hits || payload.documents || payload.items || payload.cases;
  return Array.isArray(rows) ? rows : [];
}

/**
 * Map a vendor row using only fields that are actually present. Aliases are
 * placeholders — replace them with the vendor's documented names once the
 * contract is confirmed. Never invent a citation, headnote, or related-case list.
 */
function mapCaseRow(row, source, kind) {
  if (!row || typeof row !== 'object') return null;
  const title = pick(row, ['title', 'caseTitle', 'name', 'headline']);
  const url = pick(row, ['pdfUrl', 'url', 'link', 'judgmentUrl', 'documentUrl', 'sourceUrl']);
  if (!title && !url) return null;
  const acts = row.actsCited || row.acts || row.statutes;
  return {
    title: title || 'Judgment',
    court: pick(row, ['court', 'courtName', 'forum']) || '',
    date: pick(row, ['date', 'judgmentDate', 'decisionDate']) || null,
    pdfUrl: url || '',
    sourceUrl: url || '',
    citation: pick(row, ['citation', 'neutralCitation']) || '',
    sccCitation: pick(row, ['sccCitation']) || '',
    airCitation: pick(row, ['airCitation']) || '',
    headnote: pick(row, ['headnote', 'summary', 'snippet']) || '',
    actsCited: Array.isArray(acts) ? acts.filter(Boolean).map(String) : [],
    providerCaseId: String(pick(row, ['id', 'caseId', 'documentId']) || ''),
    kind,
    attribution: `Licensed research via ${source} — structured metadata is supplied by the publisher under licence.`,
    source,
  };
}

function appendFilterParams(params, filters = {}) {
  const courts = filters.courts || (filters.court ? [filters.court] : []);
  if (courts.length) params.set('court', courts.join(','));
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
  if (filters.dateTo) params.set('dateTo', filters.dateTo);
  if (filters.judge) params.set('judge', filters.judge);
  if (filters.party) params.set('party', filters.party);
  if (filters.caseType) params.set('caseType', filters.caseType);
  const acts = filters.actsCited;
  if (Array.isArray(acts) && acts.length) params.set('actsCited', acts.join(','));
  else if (acts) params.set('actsCited', String(acts));
}

/**
 * Structured search against the licensed provider.
 * Path `/search` and query-param names are placeholders.
 *
 * @param {string} query
 * @param {{ courts?: string[], court?: string, dateFrom?: string, dateTo?: string, judge?: string, actsCited?: string[]|string, party?: string, caseType?: string, fetchImpl?: typeof fetch }} [filters]
 */
async function search(query, filters = {}) {
  const { provider, key, base } = requireConfigured();
  const params = new URLSearchParams({ q: String(query || '').trim() });
  appendFilterParams(params, filters);

  const data = await licensedGetJson({
    baseUrl: base,
    apiKey: key,
    path: `/search?${params.toString()}`,
    label: `Research/${provider}`,
    fetchImpl: filters.fetchImpl || fetch,
  });

  const rows = asList(data);
  if (!Array.isArray(rows)) {
    throw new ProviderError(
      `${provider} search did not return a results list. Confirm the contract against the vendor's docs before mapping fields.`
    );
  }

  return rows.map((row) => mapCaseRow(row, provider, 'licensed-research')).filter(Boolean);
}

/**
 * Structured metadata for one case (headnote, citations, acts referred).
 * Path `/cases/:id` is a placeholder.
 */
async function getMetadata(caseId, { fetchImpl = fetch } = {}) {
  const { provider, key, base } = requireConfigured();
  const id = String(caseId || '').trim();
  if (!id) {
    throw new ProviderError('A provider case id is required for metadata lookup.');
  }

  const data = await licensedGetJson({
    baseUrl: base,
    apiKey: key,
    path: `/cases/${encodeURIComponent(id)}`,
    label: `Research/${provider}`,
    fetchImpl,
  });

  const mapped = mapCaseRow(data, provider, 'licensed-metadata');
  if (!mapped) {
    throw new ProviderError(
      `${provider} metadata response did not include a recognisable case record. Confirm the contract against the vendor's docs.`
    );
  }
  return mapped;
}

async function getRelated(caseId, relation, { fetchImpl = fetch } = {}) {
  const { provider, key, base } = requireConfigured();
  const id = String(caseId || '').trim();
  if (!id) {
    throw new ProviderError('A provider case id is required for citator lookup.');
  }

  const data = await licensedGetJson({
    baseUrl: base,
    apiKey: key,
    path: `/cases/${encodeURIComponent(id)}/${relation}`,
    label: `Research/${provider}`,
    fetchImpl,
  });

  return asList(data)
    .map((row) => mapCaseRow(row, provider, 'licensed-research'))
    .filter(Boolean);
}

/** Later cases citing this judgment. Path `/cases/:id/cited-by` is a placeholder. */
async function getCitedBy(caseId, opts) {
  return getRelated(caseId, 'cited-by', opts);
}

/** Cases this judgment cites. Path `/cases/:id/cites` is a placeholder. */
async function getCites(caseId, opts) {
  return getRelated(caseId, 'cites', opts);
}

module.exports = {
  name: 'commercial-research',
  search,
  getMetadata,
  getCitedBy,
  getCites,
  isConfigured,
  getProviderInfo,
  getActiveProviderName,
};
