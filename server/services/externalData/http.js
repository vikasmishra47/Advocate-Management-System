const { NotConfiguredError, NotFoundError, ProviderError } = require('./errors');

function pick(data, keys) {
  if (!data || typeof data !== 'object') return '';
  for (const key of keys) {
    if (data[key] != null && data[key] !== '') return data[key];
  }
  return '';
}

function timeoutSignal(ms = 10000) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  return undefined;
}

/**
 * Licensed KYC / master-data GET. Path, auth header, and JSON shape are
 * placeholders until the chosen vendor's docs are confirmed — mapping stays
 * in the calling service, same as napixProvider.
 */
async function licensedGetJson({ baseUrl, apiKey, path, label, fetchImpl = fetch }) {
  if (!baseUrl || !apiKey) {
    throw new NotConfiguredError(
      `${label} credentials are not set. Choose a licensed vendor, then set the matching PROVIDER / API_KEY / BASE_URL variables. See docs/external-data-setup.md.`
    );
  }

  const url = `${String(baseUrl).replace(/\/$/, '')}${path}`;
  let response;
  try {
    response = await fetchImpl(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: timeoutSignal(),
    });
  } catch (err) {
    throw new ProviderError(`${label} request failed: ${err.message}`);
  }

  if (response.status === 404) {
    throw new NotFoundError(`${label} has no record for this identifier`);
  }
  if (!response.ok) {
    throw new ProviderError(`${label} returned HTTP ${response.status}. Confirm the endpoint against the vendor's docs.`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError(`${label} returned a non-JSON body. Confirm the contract against the vendor's docs.`);
  }

  return payload.data || payload.result || payload;
}

module.exports = { pick, timeoutSignal, licensedGetJson };
