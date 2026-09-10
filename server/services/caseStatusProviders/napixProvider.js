/**
 * Official eCourts data via NAPIX / API Setu.
 *
 * Inactive until NAPIX_API_KEY and NAPIX_BASE_URL are set. The HTTP path,
 * headers, and response fields below are a conservative placeholder —
 * confirm them against NAPIX's actual documentation once access is granted.
 * Do not treat this mapping as a live contract.
 */

const { NotConfiguredError, NotFoundError, ProviderError } = require('./errors');

function isConfigured() {
  return Boolean(process.env.NAPIX_API_KEY && process.env.NAPIX_BASE_URL);
}

function pick(data, keys) {
  for (const key of keys) {
    if (data[key] != null && data[key] !== '') return data[key];
  }
  return '';
}

async function fetchCaseStatus(cnrNumber) {
  const key = process.env.NAPIX_API_KEY;
  const base = process.env.NAPIX_BASE_URL;
  if (!key || !base) {
    throw new NotConfiguredError(
      'NAPIX credentials are not set. Register through NIC / Digital India, then set NAPIX_API_KEY and NAPIX_BASE_URL. See docs/napix-setup.md.'
    );
  }

  const number = String(cnrNumber || '').trim();
  if (!number) {
    throw new NotFoundError('CNR number is required');
  }

  // TO BE CONFIRMED against NAPIX's actual documentation once access is granted.
  // The path, auth header, and JSON shape are guesses and will likely change.
  const url = `${base.replace(/\/$/, '')}/v1/case-status?cnr=${encodeURIComponent(number)}`;

  let response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
    });
  } catch (err) {
    throw new ProviderError(`NAPIX request failed: ${err.message}`);
  }

  if (response.status === 404) {
    throw new NotFoundError(`NAPIX has no record for CNR ${number}`);
  }
  if (!response.ok) {
    throw new ProviderError(`NAPIX returned HTTP ${response.status}. Confirm the endpoint against official docs.`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError('NAPIX returned a non-JSON body. Confirm the contract against official docs.');
  }

  const data = payload.data || payload.result || payload;
  if (!data || typeof data !== 'object') {
    throw new ProviderError('NAPIX response did not contain a case object. Confirm the contract against official docs.');
  }

  return {
    cnrNumber: number,
    status: pick(data, ['status', 'caseStatus', 'case_status']),
    nextHearingDate: pick(data, ['nextHearingDate', 'next_hearing_date', 'nextDate']) || null,
    lastHearingOutcome: pick(data, ['lastHearingOutcome', 'lastOrder', 'last_order', 'order']),
    court: pick(data, ['court', 'courtName', 'court_name']),
    stage: pick(data, ['stage', 'caseStage', 'case_stage']),
    fetchedAt: new Date(),
    source: 'napix',
  };
}

module.exports = {
  name: 'napix',
  label: 'NAPIX',
  automated: true,
  isConfigured,
  fetchCaseStatus,
};
