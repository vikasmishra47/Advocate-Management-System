const STAFF_ROLES = ['admin', 'advocate', 'paralegal'];
const ROLES = [...STAFF_ROLES, 'client'];

const COURTS = [
  'Delhi HC',
  'District Court',
  'NCLT',
  'Supreme Court',
  'High Court',
  'Consumer Forum',
];

const CASE_STATUSES = ['Pending', 'Active', 'Order reserved', 'Closed'];

const CASE_OUTCOMES = ['Ongoing', 'Won', 'Lost', 'Settled'];

const CASE_TYPES = ['Civil', 'Criminal', 'Company', 'Family', 'Cheque bounce', 'Writ', 'Other'];

const HEARING_OUTCOMES = ['Heard', 'Order passed', 'Adjourned', 'Part-heard', 'Dismissed', 'Settled'];

const LIMITATION_THRESHOLDS = [30, 14, 7, 1];

const EXPENSE_CATEGORIES = ['Court fee', 'Travel', 'Stamp paper', 'Courier', 'Photocopying', 'Other'];

const INVOICE_STATUSES = ['Draft', 'Sent', 'Paid', 'Overdue'];

const ESIGN_STATUSES = ['Sent', 'Viewed', 'Signed', 'Expired'];

const TASK_STATUSES = ['Open', 'Done'];

const SUIT_TYPES = ['Civil suit', 'Criminal complaint', 'Company petition', 'Writ petition', 'Consumer complaint', 'Appeal'];

const DRAFT_TYPES = ['template', 'ai-generated'];

const DRAFT_STATUSES = ['Draft', 'Reviewed'];

const TEMPLATE_NAMES = [
  'Legal notice',
  'Bail application',
  'Affidavit',
  'Vakalatnama',
  'Written statement',
  'Rent agreement',
  'Sale deed',
  'Gift deed',
  'Lease deed',
  'Mortgage deed',
];

const REGISTRY_STAGES = ['Docs prepared', 'Submitted', 'Registered'];

const DEED_TYPES = ['Sale', 'Gift', 'Lease', 'Mortgage'];

const STATES = ['Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'];

const PROPERTY_TYPES = ['Residential', 'Commercial'];

const CHECKLIST_ITEMS = [
  'Original sale deed / title documents',
  'Identity proof of buyer and seller',
  'PAN cards of all parties',
  'Property tax receipt',
  'Encumbrance certificate',
  'NOC (if applicable)',
];

function defaultChecklist() {
  return CHECKLIST_ITEMS.map((item) => ({ item, checked: false }));
}

const HEARING_STATUSES = ['Ready', 'Passed Over', 'Adjourned'];

const DELEGATION_STATUSES = ['Intimated', 'Completed'];

const ITR_TYPES = ['ITR-1', 'ITR-2', 'ITR-3', 'ITR-4'];

const ITR_STAGES = ['Docs pending', 'Computation in progress', 'Filed', 'E-verified', 'Processed'];

const TAX_REGIMES = ['old', 'new'];

const FINANCIAL_YEARS = ['FY2024-25', 'FY2025-26', 'FY2026-27'];

const ITR_CHECKLIST_ITEMS = [
  'Form 16',
  'Form 26AS',
  'AIS / TIS',
  'Bank interest certificates',
  'Capital gains statements',
  'Investment proofs for deductions (80C / 80D)',
  'HRA / rent receipts',
];

function defaultItrChecklist() {
  return ITR_CHECKLIST_ITEMS.map((item) => ({ item, checked: false }));
}

const GST_PERIOD_TYPES = ['Monthly', 'Quarterly'];

const GST_RETURN_TYPES = ['GSTR-1', 'GSTR-3B', 'GSTR-9'];

const GST_STAGES = ['Data pending', 'Reconciliation', 'Filed', 'Acknowledged'];

const GST_CHECKLIST_ITEMS = [
  'Sales register',
  'Purchase register',
  'GSTR-2B reconciliation statement',
  'E-way bill summary',
  'Credit / debit notes',
];

function defaultGstChecklist() {
  return GST_CHECKLIST_ITEMS.map((item) => ({ item, checked: false }));
}

const CASE_STATUS_PROVIDERS = ['manual', 'napix', 'vendor'];
const CASE_STATUS_STALE_DAYS = 14;
const ECOURTS_DISTRICT_URL = 'https://services.ecourts.gov.in/ecourtindia_v6/';

/**
 * Official case-status search pages. District eCourts is CAPTCHA-gated and
 * does not accept a CNR query parameter we can pre-fill; High Court sites
 * vary. `supportsCnrQuery` is only true where the portal documents a query
 * param — we never auto-submit or bypass CAPTCHA.
 */
const COURT_PORTAL_URLS = {
  'Delhi HC': {
    label: 'Delhi High Court case status',
    url: 'https://delhihighcourt.nic.in/app/get-case-type-status',
    supportsCnrQuery: false,
  },
  'High Court': {
    label: 'High Court eCourts services',
    url: 'https://hcservices.ecourts.gov.in/hcservices/',
    supportsCnrQuery: false,
  },
  'District Court': {
    label: 'eCourts (district)',
    url: ECOURTS_DISTRICT_URL,
    supportsCnrQuery: false,
  },
  'Supreme Court': {
    label: 'Supreme Court case status',
    url: 'https://www.sci.gov.in/case-status-case-no/',
    supportsCnrQuery: false,
  },
  NCLT: {
    label: 'NCLT',
    url: 'https://nclt.gov.in/',
    supportsCnrQuery: false,
  },
  'Consumer Forum': {
    label: 'eCourts (district)',
    url: ECOURTS_DISTRICT_URL,
    supportsCnrQuery: false,
  },
};

/**
 * Per-court cause-list sources. `extract` stays false until that court's
 * published file is confirmed freely accessible and machine-readable — there
 * is no generic scraper. `pdf-link` / `html-table` only store a URL to open.
 */
const CAUSE_LIST_SOURCES = {
  'Delhi HC': {
    type: 'pdf-link',
    url: 'https://delhihighcourt.nic.in/',
    extract: false,
    verifiedAccessible: false,
    note: 'Official Delhi HC site publishes daily cause lists. Open the page in a new tab. PDF extraction is not enabled until this court\'s format is confirmed freely accessible and machine-readable.',
  },
  'High Court': {
    type: 'manual',
    note: 'High Court portals differ by state. Add tomorrow\'s hearings on the Calendar until a specific court adapter is verified.',
  },
  'District Court': {
    type: 'manual',
    note: 'District eCourts cause lists sit behind a CAPTCHA. Enter hearings on the Calendar; use Open on eCourts for the official search page.',
  },
  'Supreme Court': {
    type: 'pdf-link',
    url: 'https://www.sci.gov.in/daily-cause-list/',
    extract: false,
    verifiedAccessible: false,
    note: 'Supreme Court publishes daily cause lists on its site. Open the page in a new tab. Extraction is not enabled.',
  },
  NCLT: {
    type: 'pdf-link',
    url: 'https://nclt.gov.in/all-cause-list',
    extract: false,
    verifiedAccessible: false,
    note: 'NCLT publishes cause lists on its site. Open the page in a new tab. Extraction is not enabled.',
  },
  'Consumer Forum': {
    type: 'manual',
    note: 'No structured public cause list is configured. Enter hearings on the Calendar.',
  },
};

function getCourtPortal(court, cnrNumber) {
  const entry = COURT_PORTAL_URLS[court] || COURT_PORTAL_URLS['District Court'];
  let url = entry.url;
  if (entry.supportsCnrQuery && entry.cnrQueryParam && cnrNumber) {
    try {
      const parsed = new URL(entry.url);
      parsed.searchParams.set(entry.cnrQueryParam, String(cnrNumber).trim());
      url = parsed.toString();
    } catch {
      url = entry.url;
    }
  }
  return {
    label: entry.label,
    url,
    supportsCnrQuery: Boolean(entry.supportsCnrQuery),
    cnrPrefill: Boolean(entry.supportsCnrQuery && entry.cnrQueryParam && cnrNumber),
  };
}

function getCauseListSource(court) {
  const entry = CAUSE_LIST_SOURCES[court] || { type: 'manual' };
  return {
    court,
    type: entry.type || 'manual',
    url: entry.url || null,
    extract: Boolean(entry.extract),
    verifiedAccessible: Boolean(entry.verifiedAccessible),
    note: entry.note || '',
  };
}

const RATE_TABLE_KEYS = ['stampDuty', 'courtFee', 'incomeTax'];

/**
 * Official judgment-search pages. Finding a judgment (search) stays link-out:
 * we do not scrape or automate CAPTCHA-gated forms. `queryParam` is only set
 * where the portal documents a GET keyword parameter. `verifiedAccessible`
 * stays false until a live, unauthenticated structured search is confirmed.
 *
 * Fetching a judgment PDF *after* a direct URL is known is a separate gate:
 * `judgmentPdfAccess.verified` must be flipped true only after a manual check
 * that that court's PDFs download with no login and no CAPTCHA. See
 * docs/judgment-pdf-verification.md. Default is false for every court.
 */
const DEFAULT_JUDGMENT_PDF_ACCESS = {
  verified: false,
  directLinkPattern: null,
  allowedHosts: [],
  notes:
    'No confirmed unauthenticated search API — PDFs may still be open once a direct URL is known; verify manually before enabling.',
};

const JUDGMENT_SEARCH_SOURCES = {
  'Supreme Court': {
    court: 'Supreme Court',
    label: 'Supreme Court of India',
    url: 'https://www.sci.gov.in/judgements-orders/',
    queryParam: null,
    verifiedAccessible: false,
    note: 'SCI publishes judgments on its site without a login. The search form is HTML (no confirmed public JSON API), so results open the official portal rather than extracting PDF links.',
    judgmentPdfAccess: {
      verified: false,
      directLinkPattern: null,
      allowedHosts: ['www.sci.gov.in', 'sci.gov.in', 'main.sci.gov.in'],
      notes:
        'SCI often serves judgment files as static PDFs once you have a direct URL. Search itself is still HTML. Confirm a sample PDF in a private window (no login, no CAPTCHA) before setting verified: true.',
    },
  },
  'Delhi HC': {
    court: 'Delhi HC',
    label: 'Delhi High Court',
    url: 'https://delhihighcourt.nic.in/',
    queryParam: null,
    verifiedAccessible: false,
    note: 'Delhi HC publishes judgments on its site. There is no confirmed unauthenticated search API; open the official portal and use its judgment search.',
    judgmentPdfAccess: {
      verified: false,
      directLinkPattern: null,
      allowedHosts: ['delhihighcourt.nic.in', 'www.delhihighcourt.nic.in'],
      notes:
        'No confirmed unauthenticated search API — PDFs may still be open once a direct URL is known; verify manually before enabling.',
    },
  },
  'High Court': {
    court: 'High Court',
    label: 'eCourts judgment search (High Courts)',
    url: 'https://judgments.ecourts.gov.in/pdfsearch/',
    queryParam: null,
    verifiedAccessible: false,
    note: 'National Judicial Data Grid judgment search covers High Courts. The form is not a documented JSON API; LegalHelp links out and does not scrape the page.',
    judgmentPdfAccess: {
      verified: false,
      directLinkPattern: null,
      allowedHosts: ['judgments.ecourts.gov.in', 'hcservices.ecourts.gov.in'],
      notes:
        'NJDG / High Court PDF hosts vary by state. Do not enable until a specific host and URL pattern are confirmed in a private window with no login or CAPTCHA.',
    },
  },
  'District Court': {
    court: 'District Court',
    label: 'eCourts judgment search (district)',
    url: 'https://judgments.ecourts.gov.in/pdfsearch/',
    queryParam: null,
    verifiedAccessible: false,
    note: 'District-court judgments, where published, are on the same NJDG judgment portal. Open the official search — no scrape.',
    judgmentPdfAccess: {
      verified: false,
      directLinkPattern: null,
      allowedHosts: ['judgments.ecourts.gov.in', 'services.ecourts.gov.in'],
      notes:
        'District eCourts search is CAPTCHA-gated. Only enable PDF proxy after confirming the judgment file itself is a public static PDF.',
    },
  },
  NCLT: {
    court: 'NCLT',
    label: 'NCLT',
    url: 'https://nclt.gov.in/',
    queryParam: null,
    verifiedAccessible: false,
    note: 'NCLT publishes orders on its site. No confirmed open search API; open the official portal.',
    judgmentPdfAccess: {
      verified: false,
      directLinkPattern: null,
      allowedHosts: ['nclt.gov.in', 'www.nclt.gov.in'],
      notes:
        'NCLT orders may be downloadable once a direct URL is known. Verify a sample in a private window before enabling.',
    },
  },
  'Consumer Forum': {
    court: 'Consumer Forum',
    label: 'eCourts judgment search',
    url: 'https://judgments.ecourts.gov.in/pdfsearch/',
    queryParam: null,
    verifiedAccessible: false,
    note: 'Consumer-forum orders, where digitised, sit on eCourts / NJDG. Open the official search.',
    judgmentPdfAccess: {
      verified: false,
      directLinkPattern: null,
      allowedHosts: ['judgments.ecourts.gov.in'],
      notes:
        'No confirmed unauthenticated PDF chain. Keep portal link-out until a sample file is verified.',
    },
  },
};

function normalizeJudgmentPdfAccess(source) {
  const access = source?.judgmentPdfAccess || {};
  const fromUrl = [];
  try {
    if (source?.url) fromUrl.push(new URL(source.url).hostname);
  } catch {
    /* ignore invalid portal URL */
  }
  const allowedHosts = [...new Set([...(access.allowedHosts || []), ...fromUrl].filter(Boolean))];
  return {
    verified: Boolean(access.verified),
    directLinkPattern: access.directLinkPattern || null,
    allowedHosts,
    notes: access.notes || DEFAULT_JUDGMENT_PDF_ACCESS.notes,
  };
}

function getJudgmentSearchSource(court) {
  const entry = JUDGMENT_SEARCH_SOURCES[court];
  if (!entry) return null;
  return {
    ...entry,
    judgmentPdfAccess: normalizeJudgmentPdfAccess(entry),
  };
}

function getJudgmentSearchSources() {
  return Object.keys(JUDGMENT_SEARCH_SOURCES).map((court) => getJudgmentSearchSource(court));
}

function getJudgmentPdfAccess(court) {
  const source = getJudgmentSearchSource(court);
  if (!source) {
    return {
      ...DEFAULT_JUDGMENT_PDF_ACCESS,
      allowedHosts: [],
      portalUrl: null,
      label: court || '',
    };
  }
  return {
    ...source.judgmentPdfAccess,
    portalUrl: source.url || null,
    label: source.label || court,
  };
}

module.exports = {
  STAFF_ROLES,
  ROLES,
  COURTS,
  CASE_STATUSES,
  CASE_OUTCOMES,
  CASE_TYPES,
  HEARING_OUTCOMES,
  LIMITATION_THRESHOLDS,
  EXPENSE_CATEGORIES,
  INVOICE_STATUSES,
  ESIGN_STATUSES,
  TASK_STATUSES,
  SUIT_TYPES,
  DRAFT_TYPES,
  DRAFT_STATUSES,
  TEMPLATE_NAMES,
  REGISTRY_STAGES,
  DEED_TYPES,
  STATES,
  PROPERTY_TYPES,
  CHECKLIST_ITEMS,
  defaultChecklist,
  HEARING_STATUSES,
  DELEGATION_STATUSES,
  ITR_TYPES,
  ITR_STAGES,
  TAX_REGIMES,
  FINANCIAL_YEARS,
  ITR_CHECKLIST_ITEMS,
  defaultItrChecklist,
  GST_PERIOD_TYPES,
  GST_RETURN_TYPES,
  GST_STAGES,
  GST_CHECKLIST_ITEMS,
  defaultGstChecklist,
  CASE_STATUS_PROVIDERS,
  CASE_STATUS_STALE_DAYS,
  ECOURTS_DISTRICT_URL,
  COURT_PORTAL_URLS,
  CAUSE_LIST_SOURCES,
  getCourtPortal,
  getCauseListSource,
  RATE_TABLE_KEYS,
  JUDGMENT_SEARCH_SOURCES,
  DEFAULT_JUDGMENT_PDF_ACCESS,
  getJudgmentSearchSource,
  getJudgmentSearchSources,
  getJudgmentPdfAccess,
};
