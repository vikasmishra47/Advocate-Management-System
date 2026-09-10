/**
 * IFSC / bank branch lookup.
 *
 * Default provider is Razorpay's public IFSC API — no key required:
 *   GET https://ifsc.razorpay.com/{CODE}
 * Swap via IFSC_PROVIDER if a licensed alternative is configured later.
 */

const { NotConfiguredError, NotFoundError, ValidationError, ProviderError } = require('./errors');
const { timeoutSignal } = require('./http');

const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const RAZORPAY_URL = 'https://ifsc.razorpay.com';

function normalizeIFSC(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function isValidIFSC(code) {
  return IFSC_PATTERN.test(normalizeIFSC(code));
}

function getActiveProviderName() {
  return String(process.env.IFSC_PROVIDER || 'razorpay').toLowerCase().trim() || 'razorpay';
}

function isConfigured() {
  const name = getActiveProviderName();
  if (name === 'razorpay') return true;
  return Boolean(process.env.IFSC_API_KEY && process.env.IFSC_BASE_URL);
}

function getProviderInfo() {
  const provider = getActiveProviderName();
  return {
    name: 'ifsc',
    provider,
    configured: isConfigured(),
    automated: isConfigured(),
    label: provider === 'razorpay' ? 'Razorpay IFSC (public)' : provider,
  };
}

function mapRazorpay(data, code) {
  return {
    ifsc: data.IFSC || code,
    bank: data.BANK || data.BANKCODE || '',
    branch: data.BRANCH || '',
    address: data.ADDRESS || '',
    city: data.CITY || '',
    state: data.STATE || '',
    district: data.DISTRICT || '',
    contact: data.CONTACT || '',
    micr: data.MICR || '',
    source: 'razorpay',
  };
}

async function lookupRazorpay(code, fetchImpl) {
  const url = `${RAZORPAY_URL}/${encodeURIComponent(code)}`;
  let response;
  try {
    response = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: timeoutSignal(8000),
    });
  } catch (err) {
    throw new ProviderError(`Razorpay IFSC request failed: ${err.message}`);
  }

  if (response.status === 404) {
    throw new NotFoundError(`No branch found for IFSC ${code}`);
  }
  if (!response.ok) {
    throw new ProviderError(`Razorpay IFSC returned HTTP ${response.status}`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ProviderError('Razorpay IFSC returned a non-JSON body');
  }

  if (!data || data.error || !(data.BANK || data.BRANCH || data.IFSC)) {
    throw new NotFoundError(`No branch found for IFSC ${code}`);
  }

  return mapRazorpay(data, code);
}

async function lookupLicensed(code, fetchImpl) {
  const key = process.env.IFSC_API_KEY;
  const base = process.env.IFSC_BASE_URL;
  const name = getActiveProviderName();
  if (!key || !base) {
    throw new NotConfiguredError(
      `IFSC provider "${name}" is not configured. Set IFSC_API_KEY and IFSC_BASE_URL, or use IFSC_PROVIDER=razorpay (public, no key). See docs/external-data-setup.md.`
    );
  }

  const url = `${base.replace(/\/$/, '')}/${encodeURIComponent(code)}`;
  let response;
  try {
    response = await fetchImpl(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
      signal: timeoutSignal(8000),
    });
  } catch (err) {
    throw new ProviderError(`${name} IFSC request failed: ${err.message}`);
  }

  if (response.status === 404) {
    throw new NotFoundError(`No branch found for IFSC ${code}`);
  }
  if (!response.ok) {
    throw new ProviderError(`${name} IFSC returned HTTP ${response.status}`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError(`${name} IFSC returned a non-JSON body`);
  }

  const data = payload.data || payload.result || payload;
  return {
    ifsc: data.IFSC || data.ifsc || code,
    bank: data.BANK || data.bank || data.bankName || '',
    branch: data.BRANCH || data.branch || '',
    address: data.ADDRESS || data.address || '',
    city: data.CITY || data.city || '',
    state: data.STATE || data.state || '',
    district: data.DISTRICT || data.district || '',
    contact: data.CONTACT || data.contact || '',
    micr: data.MICR || data.micr || '',
    source: name,
  };
}

/**
 * @param {string} code
 * @param {{ fetchImpl?: typeof fetch }} [opts]
 */
async function lookupIFSC(code, { fetchImpl = fetch } = {}) {
  const normalized = normalizeIFSC(code);
  if (!normalized) {
    throw new ValidationError('IFSC code is required');
  }
  if (!isValidIFSC(normalized)) {
    throw new ValidationError(
      'IFSC must be 11 characters (4 letters, 0, then 6 alphanumeric), e.g. HDFC0000001'
    );
  }

  const provider = getActiveProviderName();
  if (provider === 'razorpay') {
    return lookupRazorpay(normalized, fetchImpl);
  }
  return lookupLicensed(normalized, fetchImpl);
}

module.exports = {
  lookupIFSC,
  isValidIFSC,
  normalizeIFSC,
  isConfigured,
  getProviderInfo,
  getActiveProviderName,
  IFSC_PATTERN,
};
