/**
 * Open judgment search — search-and-link, not a full-text mirror.
 *
 * Each court is configured in constants.JUDGMENT_SEARCH_SOURCES. We only
 * construct official-portal URLs (and, where a GET query param is confirmed,
 * pre-fill keywords). We never scrape gated search forms or bypass CAPTCHA.
 *
 * In-app PDF viewing is a separate gate: a result is viewable only when
 * `judgmentPdfAccess.verified` is true for that court *and* the result already
 * carries a direct public PDF URL (e.g. a licensed hit). Official search rows
 * still open the court’s portal.
 */

const { ValidationError } = require('./errors');
const { getJudgmentSearchSources, getJudgmentSearchSource } = require('../../utils/constants');
const { canViewJudgmentInApp } = require('../judgmentDocumentService');
const commercial = require('./commercialJudgmentProvider');
const research = require('./commercialResearchProvider');

function buildSearchUrl(source, query) {
  if (!source?.url) return null;
  if (!source.queryParam) return source.url;
  try {
    const parsed = new URL(source.url);
    parsed.searchParams.set(source.queryParam, query);
    return parsed.toString();
  } catch {
    return source.url;
  }
}

function decorateResult(row) {
  const candidate = row.directPdfUrl || row.pdfUrl;
  const view = canViewJudgmentInApp(candidate, row.court);
  return {
    ...row,
    directPdfUrl: view.directPdfUrl,
    inAppViewable: view.inAppViewable,
    judgmentPdfVerified: view.judgmentPdfVerified,
    fallbackUrl: row.fallbackUrl || row.pdfUrl || null,
  };
}

function officialResult(source, query) {
  const pdfUrl = buildSearchUrl(source, query);
  return decorateResult({
    title: query
      ? `Search ${source.label} for “${query}”`
      : `Open ${source.label}`,
    court: source.court,
    date: null,
    pdfUrl,
    kind: 'official-search',
    attribution: `Source: ${source.label} — official judgment portal`,
    note: source.note || '',
    verifiedAccessible: Boolean(source.verifiedAccessible),
    fallbackUrl: pdfUrl,
    headnote: '',
    actsCited: [],
    citation: '',
    providerCaseId: '',
  });
}

function composePassThroughQuery(query, filters = {}) {
  const bits = [query];
  if (filters.party) bits.push(filters.party);
  if (filters.judge) bits.push(filters.judge);
  const acts = filters.actsCited;
  if (Array.isArray(acts) && acts.length) bits.push(acts.join(' '));
  else if (acts) bits.push(String(acts));
  return bits.filter(Boolean).join(' ').trim();
}

function resolveCourtList(opts = {}) {
  const fromList = Array.isArray(opts.courts) ? opts.courts.filter(Boolean) : [];
  if (fromList.length) return fromList;
  if (opts.court && opts.court !== 'all') return [opts.court];
  return [];
}

function getProviderInfo() {
  const sources = getJudgmentSearchSources();
  return {
    name: 'judgments',
    provider: 'official-portals',
    configured: true,
    automated: false,
    label: 'Official court portals',
    courts: sources.map((s) => ({
      court: s.court,
      label: s.label,
      verifiedAccessible: s.verifiedAccessible,
      judgmentPdfVerified: Boolean(s.judgmentPdfAccess?.verified),
      url: s.url,
    })),
    commercial: commercial.getProviderInfo(),
    research: research.getProviderInfo(),
  };
}

/**
 * @param {string} query
 * @param {{ court?: string, courts?: string[], dateFrom?: string, dateTo?: string, judge?: string, actsCited?: string[]|string, party?: string, caseType?: string, fetchImpl?: typeof fetch }} [opts]
 */
async function searchJudgments(query, opts = {}) {
  const { fetchImpl = fetch } = opts;
  const q = String(query || '').trim();
  if (!q) {
    throw new ValidationError('Enter a case name, citation, or keywords');
  }

  const courtList = resolveCourtList(opts);
  const passThrough = composePassThroughQuery(q, opts);
  const sources = courtList.length
    ? courtList.map((c) => getJudgmentSearchSource(c)).filter(Boolean)
    : getJudgmentSearchSources();
  const official = [];
  const seenUrls = new Set();
  for (const source of sources) {
    if (!source?.url) continue;
    const row = officialResult(source, passThrough);
    if (!courtList.length && seenUrls.has(row.pdfUrl)) continue;
    seenUrls.add(row.pdfUrl);
    official.push(row);
  }

  let licensed = [];
  let commercialStatus = commercial.getProviderInfo();
  if (commercial.isConfigured()) {
    try {
      licensed = (await commercial.search(q, { court: courtList[0], fetchImpl })).map(decorateResult);
    } catch (err) {
      commercialStatus = {
        ...commercialStatus,
        error: err.message,
        code: err.code,
      };
    }
  }

  let researchHits = [];
  let researchStatus = research.getProviderInfo();
  if (research.isConfigured()) {
    try {
      researchHits = (await research.search(q, { ...opts, courts: courtList, fetchImpl })).map(decorateResult);
    } catch (err) {
      researchStatus = {
        ...researchStatus,
        error: err.message,
        code: err.code,
      };
    }
  }

  return {
    query: q,
    court: courtList[0] || opts.court || null,
    courts: courtList,
    filters: {
      courts: courtList,
      dateFrom: opts.dateFrom || null,
      dateTo: opts.dateTo || null,
      judge: opts.judge || '',
      actsCited: opts.actsCited || [],
      party: opts.party || '',
      caseType: opts.caseType || '',
    },
    results: [...researchHits, ...licensed, ...official],
    commercial: commercialStatus,
    research: researchStatus,
    disclaimer:
      'Official-portal results open the court’s own search. In-app PDF viewing and download are available only for courts whose judgment files have been confirmed as public, unauthenticated PDFs. LegalHelp does not scrape gated search forms or download from unverified courts.',
  };
}

module.exports = {
  searchJudgments,
  getProviderInfo,
  buildSearchUrl,
};
