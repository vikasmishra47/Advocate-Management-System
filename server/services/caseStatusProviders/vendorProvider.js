/**
 * Licensed third-party case-status feed.
 *
 * Inactive until VENDOR_API_KEY and VENDOR_BASE_URL are set (ECOURTS_API_KEY /
 * ECOURTS_API_URL are accepted as aliases for an existing aggregator setup).
 * Request/response mapping stays in this file so swapping vendors later does
 * not touch controllers or the frontend.
 */

const { NotConfiguredError, NotFoundError, ProviderError } = require('./errors');

function vendorName() {
  return process.env.VENDOR_NAME || 'licensed vendor';
}

function credentials() {
  const key = process.env.VENDOR_API_KEY || process.env.ECOURTS_API_KEY;
  const base = process.env.VENDOR_BASE_URL || process.env.ECOURTS_API_URL;
  return { key, base };
}

function isConfigured() {
  const { key, base } = credentials();
  return Boolean(key && base);
}

function pick(data, keys) {
  for (const key of keys) {
    if (data[key] != null && data[key] !== '') return data[key];
  }
  return '';
}

async function fetchCaseStatus(cnrNumber) {
  const { key, base } = credentials();
  const name = vendorName();
  if (!key || !base) {
    throw new NotConfiguredError(
      `${name} credentials are not set. Set VENDOR_API_KEY and VENDOR_BASE_URL (or ECOURTS_API_KEY / ECOURTS_API_URL).`
    );
  }

  const number = String(cnrNumber || '').trim();
  if (!number) {
    throw new NotFoundError('CNR number is required');
  }

  // Mapping is isolated here. Adjust path and fields when a vendor is chosen.
  const url = `${base.replace(/\/$/, '')}/cnr/${encodeURIComponent(number)}`;

  let response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
    });
  } catch (err) {
    throw new ProviderError(`${name} request failed: ${err.message}`);
  }

  if (response.status === 404) {
    throw new NotFoundError(`${name} has no record for CNR ${number}`);
  }
  if (!response.ok) {
    throw new ProviderError(`${name} returned HTTP ${response.status}`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError(`${name} returned a non-JSON body`);
  }

  const data = payload.data || payload.result || payload;
  if (!data || typeof data !== 'object') {
    throw new ProviderError(`${name} response did not contain a case object`);
  }

  return {
    cnrNumber: number,
    status: pick(data, ['status', 'caseStatus', 'case_status']),
    nextHearingDate: pick(data, ['nextHearingDate', 'next_hearing_date', 'nextDate']) || null,
    lastHearingOutcome: pick(data, ['lastHearingOutcome', 'lastOrder', 'last_order', 'order']),
    court: pick(data, ['court', 'courtName', 'court_name']),
    stage: pick(data, ['stage', 'caseStage', 'case_stage']),
    fetchedAt: new Date(),
    source: 'vendor',
  };
}

module.exports = {
  name: 'vendor',
  label: process.env.VENDOR_NAME || 'Vendor',
  automated: true,
  isConfigured,
  fetchCaseStatus,
};
