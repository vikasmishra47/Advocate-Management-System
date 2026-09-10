/**
 * Udyam (MSME) registration verification.
 *
 * The official portal (udyamregistration.gov.in) exposes a verification page
 * that is typically CAPTCHA-gated — this service does not scrape it. Live
 * lookup requires UDYAM_PROVIDER credentials. Unconfigured → NotConfiguredError.
 */

const { NotConfiguredError, NotFoundError, ValidationError } = require('./errors');
const { pick, licensedGetJson } = require('./http');

const UDYAM_PATTERN = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/;
const UDYAM_VERIFY_PORTAL = 'https://udyamregistration.gov.in/Government-India/Ministry-MSME-Udyam-Registration.htm';

function normalizeUdyam(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function isValidUdyam(number) {
  return UDYAM_PATTERN.test(normalizeUdyam(number));
}

function getActiveProviderName() {
  return String(process.env.UDYAM_PROVIDER || '').toLowerCase().trim();
}

function isConfigured() {
  const name = getActiveProviderName();
  return Boolean(name && process.env.UDYAM_API_KEY && process.env.UDYAM_BASE_URL);
}

function getProviderInfo() {
  const provider = getActiveProviderName() || '';
  return {
    name: 'udyam',
    provider: provider || null,
    configured: isConfigured(),
    automated: isConfigured(),
    label: provider || 'Not configured',
    portalUrl: UDYAM_VERIFY_PORTAL,
    message: isConfigured()
      ? null
      : 'UDYAM_PROVIDER is unset. Confirm a Udyam number on the official portal, or license a KYC vendor. See docs/external-data-setup.md.',
  };
}

/**
 * @param {string} udyamNumber
 * @param {{ fetchImpl?: typeof fetch }} [opts]
 */
async function verifyUdyam(udyamNumber, { fetchImpl = fetch } = {}) {
  const normalized = normalizeUdyam(udyamNumber);
  if (!normalized) {
    throw new ValidationError('Udyam registration number is required');
  }
  if (!isValidUdyam(normalized)) {
    throw new ValidationError('Udyam number must look like UDYAM-XX-00-0000000');
  }

  const provider = getActiveProviderName();
  const key = process.env.UDYAM_API_KEY;
  const base = process.env.UDYAM_BASE_URL;

  if (!provider || !key || !base) {
    throw new NotConfiguredError(
      'Udyam verification is not configured. The official portal is typically CAPTCHA-gated; set UDYAM_PROVIDER, UDYAM_API_KEY, and UDYAM_BASE_URL after licensing a vendor, or confirm the number on the MSME site. See docs/external-data-setup.md.',
      {
        udyamNumber: normalized,
        configured: false,
        portalUrl: UDYAM_VERIFY_PORTAL,
      }
    );
  }

  const data = await licensedGetJson({
    baseUrl: base,
    apiKey: key,
    path: `/udyam/${encodeURIComponent(normalized)}`,
    label: `Udyam/${provider}`,
    fetchImpl,
  });

  if (!data || typeof data !== 'object') {
    throw new NotFoundError(`No Udyam record for ${normalized}`);
  }

  const statusRaw = String(pick(data, ['status', 'registrationStatus', 'udyamStatus']) || '');
  let status = statusRaw;
  if (/active|valid|regist/i.test(statusRaw) && !/cancel|inactiv/i.test(statusRaw)) status = 'Active';
  else if (/cancel|inactiv/i.test(statusRaw)) status = 'Inactive';

  return {
    udyamNumber: pick(data, ['udyamNumber', 'udyam', 'registrationNumber']) || normalized,
    enterpriseName: pick(data, ['enterpriseName', 'name', 'legalName', 'organisationName']),
    organisationType: pick(data, ['organisationType', 'type', 'enterpriseType']),
    majorActivity: pick(data, ['majorActivity', 'activity']),
    classification: pick(data, ['classification', 'category', 'enterpriseCategory']),
    status: status || 'Unknown',
    dateOfRegistration: pick(data, ['dateOfRegistration', 'registrationDate', 'commencementDate']) || null,
    configured: true,
    source: provider,
    portalUrl: UDYAM_VERIFY_PORTAL,
  };
}

module.exports = {
  verifyUdyam,
  isValidUdyam,
  normalizeUdyam,
  isConfigured,
  getProviderInfo,
  getActiveProviderName,
  UDYAM_PATTERN,
  UDYAM_VERIFY_PORTAL,
};
