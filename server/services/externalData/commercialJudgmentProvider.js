/**
 * Optional commercial full-text judgment search (Indian Kanoon / SCC Online /
 * Manupatra). Inactive until a licensing agreement exists and
 * JUDGMENT_PROVIDER + JUDGMENT_API_KEY + JUDGMENT_BASE_URL are set.
 *
 * Do not scrape those sites. This file is the only place their HTTP contract
 * should be mapped once a licence is in place.
 */

const { NotConfiguredError, ProviderError } = require('./errors');
const { pick, licensedGetJson } = require('./http');

function getActiveProviderName() {
  return String(process.env.JUDGMENT_PROVIDER || '').toLowerCase().trim();
}

function isConfigured() {
  return Boolean(getActiveProviderName() && process.env.JUDGMENT_API_KEY && process.env.JUDGMENT_BASE_URL);
}

function getProviderInfo() {
  const provider = getActiveProviderName() || '';
  return {
    name: 'commercial-judgments',
    provider: provider || null,
    configured: isConfigured(),
    automated: isConfigured(),
    label: provider || 'Not licensed',
    message: isConfigured()
      ? null
      : 'Commercial full-text search (Indian Kanoon / SCC Online / Manupatra) is inactive until you have a licensing agreement and set JUDGMENT_PROVIDER, JUDGMENT_API_KEY, and JUDGMENT_BASE_URL.',
  };
}

function mapHit(row, source) {
  const title = pick(row, ['title', 'caseTitle', 'name', 'headline']) || 'Judgment';
  const pdfUrl = pick(row, ['pdfUrl', 'url', 'link', 'judgmentUrl', 'documentUrl']);
  if (!pdfUrl) return null;
  return {
    title,
    court: pick(row, ['court', 'courtName', 'forum']) || '',
    date: pick(row, ['date', 'judgmentDate', 'decisionDate']) || null,
    pdfUrl,
    kind: 'licensed-result',
    attribution: `Licensed search via ${source} — follow the publisher's terms; prefer the official court PDF where linked.`,
    source,
  };
}

/**
 * @param {string} query
 * @param {{ court?: string, fetchImpl?: typeof fetch }} [opts]
 */
async function search(query, { court, fetchImpl = fetch } = {}) {
  const provider = getActiveProviderName();
  const key = process.env.JUDGMENT_API_KEY;
  const base = process.env.JUDGMENT_BASE_URL;

  if (!provider || !key || !base) {
    throw new NotConfiguredError(
      'Commercial judgment search is not licensed. Official court portals are used instead. See docs/external-data-setup.md.'
    );
  }

  const params = new URLSearchParams({ q: query });
  if (court) params.set('court', court);

  const data = await licensedGetJson({
    baseUrl: base,
    apiKey: key,
    path: `/search?${params.toString()}`,
    label: `Judgments/${provider}`,
    fetchImpl,
  });

  const rows = Array.isArray(data) ? data : data.results || data.hits || data.documents || [];
  if (!Array.isArray(rows)) {
    throw new ProviderError(`${provider} search did not return a results list. Confirm the contract against the vendor's docs.`);
  }

  return rows.map((row) => mapHit(row, provider)).filter(Boolean);
}

module.exports = {
  name: 'commercial',
  search,
  isConfigured,
  getProviderInfo,
  getActiveProviderName,
};
