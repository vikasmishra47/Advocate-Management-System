export const COURTS = [
  'Delhi HC',
  'District Court',
  'NCLT',
  'Supreme Court',
  'High Court',
  'Consumer Forum',
];

export const CASE_STATUSES = ['Pending', 'Active', 'Order reserved', 'Closed'];

export const DRAFT_STATUSES = ['Draft', 'Reviewed'];

export const REGISTRY_STAGES = ['Docs prepared', 'Submitted', 'Registered'];

export const DEED_TYPES = ['Sale', 'Gift', 'Lease', 'Mortgage'];

export const STATES = ['Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka'];

export const PROPERTY_TYPES = ['Residential', 'Commercial'];

export const ROLES = ['admin', 'advocate', 'paralegal', 'client'];

export const CASE_OUTCOMES = ['Ongoing', 'Won', 'Lost', 'Settled'];

export const CASE_TYPES = ['Civil', 'Criminal', 'Company', 'Family', 'Cheque bounce', 'Writ', 'Other'];

export const RESEARCH_CASE_TYPES = ['Civil', 'Criminal', 'Writ', 'Appeal', 'Company', 'Family', 'Cheque bounce', 'Other'];

export const HIGHLIGHT_COLORS = [
  { id: 'gold', label: 'Gold' },
  { id: 'amber', label: 'Amber' },
  { id: 'sage', label: 'Sage' },
];

export const HEARING_OUTCOMES = ['Heard', 'Order passed', 'Adjourned', 'Part-heard', 'Dismissed', 'Settled'];

export const EXPENSE_CATEGORIES = ['Court fee', 'Travel', 'Stamp paper', 'Courier', 'Photocopying', 'Other'];

export const INVOICE_STATUSES = ['Draft', 'Sent', 'Paid', 'Overdue'];

export const SUIT_TYPES = ['Civil suit', 'Criminal complaint', 'Company petition', 'Writ petition', 'Consumer complaint', 'Appeal'];

export const HEARING_STATUSES = ['Ready', 'Passed Over', 'Adjourned'];

export const CASE_STATUS_STALE_DAYS = 14;

export const ECOURTS_DISTRICT_URL = 'https://services.ecourts.gov.in/ecourtindia_v6/';

export const COURT_PORTAL_URLS = {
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

export function getCourtPortal(court, cnrNumber) {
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
  return { ...entry, url };
}

export const DELEGATION_STATUSES = ['Intimated', 'Completed'];

export const PAGE_TITLES = {
  dashboard: 'Legal case management',
  cases: 'My Cases',
  clients: 'Clients',
  drafts: 'Drafts',
  research: 'Legal research',
  savedResearch: 'Saved research',
  statutes: 'Statute browser',
  judgments: 'Legal research',
  registry: 'Registry',
  rateTables: 'Update rates',
  itr: 'ITR',
  gst: 'GST',
  documents: 'Document',
  calendar: 'Hearings',
  causeList: 'Cause List',
  delegations: 'Juniors',
  reports: 'Reports',
  limitations: 'Limitation alerts',
  account: 'Account settings',
};

export const ITR_TYPES = ['ITR-1', 'ITR-2', 'ITR-3', 'ITR-4'];

export const ITR_STAGES = ['Docs pending', 'Computation in progress', 'Filed', 'E-verified', 'Processed'];

export const TAX_REGIMES = [
  { id: 'old', label: 'Old regime' },
  { id: 'new', label: 'New regime' },
];

export const FINANCIAL_YEARS = ['FY2024-25', 'FY2025-26', 'FY2026-27'];

export const GST_PERIOD_TYPES = ['Monthly', 'Quarterly'];

export const GST_RETURN_TYPES = ['GSTR-1', 'GSTR-3B', 'GSTR-9'];

export const GST_STAGES = ['Data pending', 'Reconciliation', 'Filed', 'Acknowledged'];

export const GST_RATE_SLABS = [5, 12, 18, 28];

export const BADGE_VARIANTS = {
  Ready: 'ready',
  Active: 'ready',
  Completed: 'completed',
  Reviewed: 'completed',
  Registered: 'completed',
  Closed: 'completed',
  Filed: 'ready',
  'Passed Over': 'dim',
  Adjourned: 'dim',
  Intimated: 'dim',
  Pending: 'dim',
  Draft: 'dim',
  Submitted: 'dim',
  'Docs prepared': 'dim',
  'Order reserved': 'dim',
  'Docs pending': 'dim',
  'Computation in progress': 'dim',
  'E-verified': 'completed',
  Processed: 'completed',
  'Data pending': 'dim',
  Reconciliation: 'dim',
  Acknowledged: 'completed',
  Overdue: 'urgent',
  'Due today': 'urgent',
  '1 day left': 'urgent',
  Paid: 'completed',
  Sent: 'ready',
  Won: 'completed',
  Lost: 'urgent',
  Settled: 'ready',
  Ongoing: 'dim',
  Verified: 'completed',
  Invalid: 'urgent',
  Unverified: 'dim',
  Cancelled: 'urgent',
};

export const ITR_REFERENCES = [
  {
    type: 'ITR-1',
    title: 'ITR-1 (Sahaj)',
    subtitle: 'Resident individuals — salary / pension, one house property, other income',
    icon: 'receipt',
    documents: [
      'Form 16 from employer',
      'Form 26AS',
      'AIS / TIS',
      'Bank interest certificates',
      'Investment proofs (80C / 80D) — old regime',
    ],
  },
  {
    type: 'ITR-2',
    title: 'ITR-2',
    subtitle: 'Individuals / HUFs with capital gains or more than one house property',
    icon: 'fileDollar',
    documents: [
      'Form 16 / 16A',
      'Form 26AS and AIS / TIS',
      'Capital gains statements (broker / fund house)',
      'Bank interest certificates',
      'Property sale / purchase documents',
    ],
  },
  {
    type: 'ITR-3',
    title: 'ITR-3',
    subtitle: 'Individuals / HUFs with business or professional income',
    icon: 'receipt',
    documents: [
      'Books of account / P&L and balance sheet',
      'Form 26AS and AIS / TIS',
      'GST returns (if registered)',
      'Bank statements and interest certificates',
      'Capital gains and investment proofs',
    ],
  },
  {
    type: 'ITR-4',
    title: 'ITR-4 (Sugam)',
    subtitle: 'Presumptive business / profession under 44AD, 44ADA or 44AE',
    icon: 'fileDollar',
    documents: [
      'Turnover / gross receipts summary',
      'Form 26AS and AIS / TIS',
      'Bank interest certificates',
      'GST summary (if registered)',
      'Investment proofs for deductions — old regime',
    ],
  },
];

export const GST_REFERENCES = [
  {
    type: 'GSTR-1',
    title: 'GSTR-1',
    subtitle: 'Outward supplies — invoices, debit/credit notes, exports',
    icon: 'percentage',
    due: '11th of the following month (monthly) · 13th of the month after the quarter (QRMP)',
    covers: [
      'B2B and B2C outward supplies',
      'Credit and debit notes issued',
      'Exports and SEZ supplies',
      'Amendments to earlier invoices',
    ],
  },
  {
    type: 'GSTR-3B',
    title: 'GSTR-3B',
    subtitle: 'Summary return of outward/inward supplies, ITC and net tax',
    icon: 'report',
    due: '20th of the following month (monthly) · 22nd/24th of the month after the quarter (QRMP)',
    covers: [
      'Taxable, exempt and nil-rated supplies',
      'Input tax credit claimed and reversed',
      'Tax payable in cash vs ITC',
      'Interest and late fee, if any',
    ],
  },
  {
    type: 'GSTR-9',
    title: 'GSTR-9',
    subtitle: 'Annual return consolidating monthly/quarterly filings',
    icon: 'percentage',
    due: '31 December following the end of the financial year (subject to CBIC notification)',
    covers: [
      'Annual outward and inward supplies',
      'ITC availed, reversed and lapsed',
      'Tax paid versus payable',
      'Late fees and other liabilities',
    ],
  },
];

export const LEGAL_TEMPLATES = [
  {
    name: 'Legal notice',
    subtitle: 'Demand or cease-and-desist notice',
    icon: 'mail',
    fields: [
      { name: 'sender', label: 'On behalf of', placeholder: 'Client name' },
      { name: 'recipient', label: 'Addressed to', placeholder: 'Opposite party' },
      { name: 'reference', label: 'Case / reference', placeholder: 'Optional case number', required: false },
      { name: 'facts', label: 'Key facts', type: 'textarea' },
    ],
  },
  {
    name: 'Bail application',
    subtitle: 'Regular or anticipatory bail draft',
    icon: 'gavel',
    fields: [
      { name: 'accused', label: 'Accused', placeholder: 'Full name' },
      { name: 'fir', label: 'FIR / case number', placeholder: 'e.g. FIR 12/2026' },
      { name: 'court', label: 'Court', placeholder: 'District Court' },
      { name: 'facts', label: 'Grounds', type: 'textarea' },
    ],
  },
  {
    name: 'Affidavit',
    subtitle: 'Sworn statement of facts',
    icon: 'writing',
    fields: [
      { name: 'deponent', label: 'Deponent', placeholder: 'Full name' },
      { name: 'reference', label: 'Case reference', placeholder: 'Case number', required: false },
      { name: 'facts', label: 'Statements', type: 'textarea' },
    ],
  },
  {
    name: 'Vakalatnama',
    subtitle: 'Authorization to appear and plead',
    icon: 'signature',
    fields: [
      { name: 'client', label: 'Client', placeholder: 'Party name' },
      { name: 'caseNumber', label: 'Case number', placeholder: 'e.g. CS 12/2026' },
      { name: 'court', label: 'Court', placeholder: 'Delhi HC' },
    ],
  },
  {
    name: 'Written statement',
    subtitle: 'Reply of the defendant',
    icon: 'fileText',
    fields: [
      { name: 'defendant', label: 'Defendant', placeholder: 'Name' },
      { name: 'plaintiff', label: 'Plaintiff', placeholder: 'Name' },
      { name: 'caseNumber', label: 'Case number', placeholder: 'e.g. CS 12/2026' },
      { name: 'facts', label: 'Reply / para-wise points', type: 'textarea' },
    ],
  },
  {
    name: 'Rent agreement',
    subtitle: 'Residential or commercial lease',
    icon: 'home',
    fields: [
      { name: 'landlord', label: 'Landlord', placeholder: 'Name' },
      { name: 'tenant', label: 'Tenant', placeholder: 'Name' },
      { name: 'property', label: 'Property address', placeholder: 'Full address' },
      { name: 'rent', label: 'Monthly rent', placeholder: 'e.g. 35000' },
      { name: 'term', label: 'Term', placeholder: 'e.g. 11 months' },
    ],
  },
];

export const DEED_TEMPLATES = [
  {
    name: 'Sale deed',
    deedType: 'Sale',
    subtitle: 'Transfer of immovable property for consideration',
    icon: 'homeDollar',
    fields: [
      { name: 'seller', label: 'Seller', placeholder: 'Full name' },
      { name: 'buyer', label: 'Buyer', placeholder: 'Full name' },
      { name: 'property', label: 'Property', placeholder: 'Address / description' },
      { name: 'consideration', label: 'Consideration', placeholder: 'Amount in rupees' },
    ],
  },
  {
    name: 'Gift deed',
    deedType: 'Gift',
    subtitle: 'Voluntary transfer without consideration',
    icon: 'gift',
    fields: [
      { name: 'donor', label: 'Donor', placeholder: 'Full name' },
      { name: 'donee', label: 'Donee', placeholder: 'Full name' },
      { name: 'property', label: 'Property', placeholder: 'Address / description' },
    ],
  },
  {
    name: 'Lease deed',
    deedType: 'Lease',
    subtitle: 'Lease of immovable property',
    icon: 'key',
    fields: [
      { name: 'lessor', label: 'Lessor', placeholder: 'Full name' },
      { name: 'lessee', label: 'Lessee', placeholder: 'Full name' },
      { name: 'property', label: 'Property', placeholder: 'Address' },
      { name: 'term', label: 'Term', placeholder: 'e.g. 3 years' },
      { name: 'rent', label: 'Rent', placeholder: 'Monthly rent' },
    ],
  },
  {
    name: 'Mortgage deed',
    deedType: 'Mortgage',
    subtitle: 'Security for a loan over property',
    icon: 'bank',
    fields: [
      { name: 'mortgagor', label: 'Mortgagor', placeholder: 'Borrower' },
      { name: 'mortgagee', label: 'Mortgagee', placeholder: 'Lender' },
      { name: 'property', label: 'Property', placeholder: 'Address' },
      { name: 'loan', label: 'Loan amount', placeholder: 'Amount in rupees' },
    ],
  },
];
