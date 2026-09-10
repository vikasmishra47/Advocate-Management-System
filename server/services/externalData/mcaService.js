/**
 * MCA company master data.
 *
 * MCA21's public search is CAPTCHA-gated — this never calls it. Lookup runs
 * only against a licensed data reseller selected via MCA_PROVIDER.
 * Unconfigured → NotConfiguredError (same contract as the NAPIX scaffold).
 */

const { NotConfiguredError, NotFoundError, ValidationError } = require('./errors');
const { pick, licensedGetJson } = require('./http');

const CIN_PATTERN = /^[UL][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

function normalizeCIN(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function isValidCIN(cin) {
  return CIN_PATTERN.test(normalizeCIN(cin));
}

function getActiveProviderName() {
  return String(process.env.MCA_PROVIDER || '').toLowerCase().trim();
}

function isConfigured() {
  const name = getActiveProviderName();
  return Boolean(name && process.env.MCA_API_KEY && process.env.MCA_BASE_URL);
}

function getProviderInfo() {
  const provider = getActiveProviderName() || '';
  return {
    name: 'mca',
    provider: provider || null,
    configured: isConfigured(),
    automated: isConfigured(),
    label: provider || 'Not configured',
    message: isConfigured()
      ? null
      : 'MCA_PROVIDER is unset. MCA21 public search is CAPTCHA-gated; company master data needs a licensed reseller. See docs/external-data-setup.md.',
  };
}

function asDirectorList(value) {
  if (Array.isArray(value)) {
    return value
      .map((row) => (typeof row === 'string' ? row : row.name || row.directorName || row.fullName || ''))
      .map((name) => String(name).trim())
      .filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

/**
 * @param {string} cin
 * @param {{ fetchImpl?: typeof fetch }} [opts]
 */
async function lookupCompany(cin, { fetchImpl = fetch } = {}) {
  const normalized = normalizeCIN(cin);
  if (!normalized) {
    throw new ValidationError('CIN is required');
  }
  if (!isValidCIN(normalized)) {
    throw new ValidationError('CIN must be 21 characters (e.g. U12345DL2020PTC123456)');
  }

  const provider = getActiveProviderName();
  const key = process.env.MCA_API_KEY;
  const base = process.env.MCA_BASE_URL;

  if (!provider || !key || !base) {
    throw new NotConfiguredError(
      'MCA company lookup is not configured. MCA21 is CAPTCHA-gated; set MCA_PROVIDER, MCA_API_KEY, and MCA_BASE_URL after licensing a data reseller. See docs/external-data-setup.md.',
      { cin: normalized, configured: false }
    );
  }

  const data = await licensedGetJson({
    baseUrl: base,
    apiKey: key,
    path: `/cin/${encodeURIComponent(normalized)}`,
    label: `MCA/${provider}`,
    fetchImpl,
  });

  if (!data || typeof data !== 'object') {
    throw new NotFoundError(`No MCA record for CIN ${normalized}`);
  }

  const statusRaw = String(pick(data, ['status', 'companyStatus', 'company_status']) || '');
  let status = statusRaw;
  if (/struck/i.test(statusRaw)) status = 'Struck off';
  else if (/active/i.test(statusRaw)) status = 'Active';

  return {
    cin: pick(data, ['cin', 'CIN']) || normalized,
    companyName: pick(data, ['companyName', 'company_name', 'name', 'legalName']),
    incorporationDate: pick(data, ['incorporationDate', 'dateOfIncorporation', 'incorporation_date']) || null,
    registeredOffice: pick(data, ['registeredOffice', 'registered_office', 'address', 'registeredAddress']),
    status: status || 'Unknown',
    directors: asDirectorList(data.directors || data.directorNames || data.directorsList),
    configured: true,
    source: provider,
  };
}

module.exports = {
  lookupCompany,
  isValidCIN,
  normalizeCIN,
  isConfigured,
  getProviderInfo,
  getActiveProviderName,
  CIN_PATTERN,
};
