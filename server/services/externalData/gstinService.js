/**
 * GSTIN verification.
 *
 * Always validates the 15-character checksum locally (no network). Live
 * legal-name / status lookup requires a licensed KYC vendor — GST's own
 * taxpayer search is CAPTCHA-gated and is not called from here.
 *
 * GSTIN_PROVIDER unset → NotConfiguredError after a valid checksum.
 */

const { NotConfiguredError, NotFoundError, ValidationError } = require('./errors');
const { pick, licensedGetJson } = require('./http');

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

function normalizeGSTIN(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function gstinCheckDigit(first14) {
  let factor = 1;
  let total = 0;
  for (const ch of first14) {
    const code = GSTIN_CHARS.indexOf(ch);
    if (code < 0) return '';
    let product = factor * code;
    factor = factor === 2 ? 1 : 2;
    product = Math.floor(product / 36) + (product % 36);
    total += product;
  }
  const checkCode = (36 - (total % 36)) % 36;
  return GSTIN_CHARS[checkCode];
}

function isChecksumValid(gstin) {
  const value = normalizeGSTIN(gstin);
  if (value.length !== 15) return false;
  return gstinCheckDigit(value.slice(0, 14)) === value[14];
}

function isValidGSTINFormat(gstin) {
  const value = normalizeGSTIN(gstin);
  return GSTIN_PATTERN.test(value) && isChecksumValid(value);
}

function getActiveProviderName() {
  return String(process.env.GSTIN_PROVIDER || '').toLowerCase().trim();
}

function isConfigured() {
  const name = getActiveProviderName();
  return Boolean(name && process.env.GSTIN_API_KEY && process.env.GSTIN_BASE_URL);
}

function getProviderInfo() {
  const provider = getActiveProviderName() || '';
  return {
    name: 'gstin',
    provider: provider || null,
    configured: isConfigured(),
    automated: isConfigured(),
    label: provider || 'Not configured',
    message: isConfigured()
      ? null
      : 'GSTIN_PROVIDER is unset. Format/checksum is checked locally; live legal-name and Active/Cancelled status need a licensed KYC vendor. See docs/external-data-setup.md.',
  };
}

function mapVendorRecord(data, gstin, source) {
  const statusRaw = String(pick(data, ['status', 'gstinStatus', 'registrationStatus', 'sts']) || '').toLowerCase();
  let registrationStatus = pick(data, ['status', 'gstinStatus', 'registrationStatus', 'sts']) || '';
  if (/active|valid|registered/.test(statusRaw) && !/cancel|inactiv|suspend/.test(statusRaw)) {
    registrationStatus = 'Active';
  } else if (/cancel/.test(statusRaw)) {
    registrationStatus = 'Cancelled';
  } else if (/inactiv|suspend/.test(statusRaw)) {
    registrationStatus = 'Inactive';
  }

  return {
    gstin,
    legalName: pick(data, ['legalName', 'lgnm', 'tradeName', 'trade_name', 'name', 'businessName']),
    tradeName: pick(data, ['tradeName', 'trade_name', 'tradeNam']),
    registrationStatus: registrationStatus || 'Unknown',
    registrationDate: pick(data, ['registrationDate', 'rgdt', 'regDate', 'dateOfRegistration']) || null,
    taxpayerType: pick(data, ['taxpayerType', 'dty', 'ctb']),
    state: pick(data, ['state', 'stj', 'pradr.state']),
    configured: true,
    checksumValid: true,
    source,
  };
}

/**
 * @param {string} gstin
 * @param {{ fetchImpl?: typeof fetch }} [opts]
 */
async function verifyGSTIN(gstin, { fetchImpl = fetch } = {}) {
  const normalized = normalizeGSTIN(gstin);
  if (!normalized) {
    throw new ValidationError('GSTIN is required');
  }
  if (normalized.length !== 15 || !GSTIN_PATTERN.test(normalized)) {
    throw new ValidationError('GSTIN must be 15 characters in the official format (e.g. 07AABCU9603R1ZM)');
  }
  if (!isChecksumValid(normalized)) {
    throw new ValidationError('GSTIN checksum is invalid — check the last character');
  }

  const provider = getActiveProviderName();
  const key = process.env.GSTIN_API_KEY;
  const base = process.env.GSTIN_BASE_URL;

  if (!provider || !key || !base) {
    throw new NotConfiguredError(
      'GSTIN verification is not configured. Checksum is valid, but live legal-name and registration status need GSTIN_PROVIDER, GSTIN_API_KEY, and GSTIN_BASE_URL. The GST portal search is CAPTCHA-gated and is not used. See docs/external-data-setup.md.',
      { gstin: normalized, checksumValid: true, configured: false }
    );
  }

  const data = await licensedGetJson({
    baseUrl: base,
    apiKey: key,
    path: `/gstin/${encodeURIComponent(normalized)}`,
    label: `GSTIN/${provider}`,
    fetchImpl,
  });

  if (!data || typeof data !== 'object') {
    throw new NotFoundError(`No GSTIN record for ${normalized}`);
  }

  return mapVendorRecord(data, normalized, provider);
}

module.exports = {
  verifyGSTIN,
  isValidGSTINFormat,
  isChecksumValid,
  gstinCheckDigit,
  normalizeGSTIN,
  isConfigured,
  getProviderInfo,
  getActiveProviderName,
  GSTIN_PATTERN,
};
