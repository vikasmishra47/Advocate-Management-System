const {
  getActiveProviderName,
  getProvider,
  NotConfiguredError,
  NotFoundError,
  ProviderError,
} = require('./caseStatusProviders');
const { CASE_STATUSES, CASE_STATUS_STALE_DAYS, getCourtPortal, getCauseListSource } = require('../utils/constants');

const PROVIDER_LABELS = {
  manual: 'Manual',
  napix: 'NAPIX',
  vendor: process.env.VENDOR_NAME || 'Vendor',
};

const STATUS_ALIASES = {
  pending: 'Pending',
  active: 'Active',
  'order reserved': 'Order reserved',
  disposed: 'Closed',
  closed: 'Closed',
  dismissed: 'Closed',
};

function mapStatus(value) {
  if (!value) return '';
  if (CASE_STATUSES.includes(value)) return value;
  const alias = STATUS_ALIASES[String(value).trim().toLowerCase()];
  return alias || '';
}

function getProviderInfo(court, cnrNumber) {
  const name = getActiveProviderName();
  const provider = getProvider(name);
  const configured = provider.isConfigured();
  const automated = Boolean(provider.automated && configured);
  const label = PROVIDER_LABELS[name] || provider.label || name;

  let message;
  if (name === 'manual') {
    message = 'Status is recorded by hand after checking the official court portal.';
  } else if (!configured) {
    message = `${label} is selected but credentials are not set. Using manual sync until they are added.`;
  } else {
    message = `Case status is fetched from ${label}.`;
  }

  return {
    provider: name,
    label,
    configured,
    automated,
    needsManual: !automated,
    staleAfterDays: CASE_STATUS_STALE_DAYS,
    message,
    courtPortal: getCourtPortal(court, cnrNumber),
    causeListSource: getCauseListSource(court),
  };
}

async function fetchCaseStatus(cnrNumber) {
  const name = getActiveProviderName();
  const provider = getProvider(name);
  try {
    return await provider.fetchCaseStatus(cnrNumber);
  } catch (err) {
    if (err instanceof NotConfiguredError) {
      return {
        needsManual: true,
        provider: name,
        message: err.message,
        reason: 'not_configured',
      };
    }
    throw err;
  }
}

function applyStatusToCase(caseDoc, result = {}, extra = {}, userId) {
  const nextHearing = extra.nextHearingDate || result.nextHearingDate;
  const mappedStatus = mapStatus(extra.status || result.status);
  const bits = [
    extra.lastHearingOutcome || extra.lastOrder || result.lastHearingOutcome,
    extra.stage || result.stage,
  ].filter(Boolean);
  const summary = bits.join(' · ') || 'Status checked';
  const source = result.source && result.source !== 'manual' ? 'ecourts' : 'manual';

  if (nextHearing) caseDoc.nextHearingDate = new Date(nextHearing);
  if (mappedStatus) caseDoc.status = mappedStatus;

  caseDoc.orderSheet = caseDoc.orderSheet || [];
  caseDoc.orderSheet.push({
    date: extra.orderDate ? new Date(extra.orderDate) : new Date(),
    source,
    summary,
    nextDate: nextHearing ? new Date(nextHearing) : undefined,
    status: mappedStatus || extra.status || result.status || caseDoc.status,
  });
  caseDoc.lastSyncedAt = new Date();
  if (userId) caseDoc.lastSyncedBy = userId;
  return caseDoc;
}

function hasManualPayload(body = {}) {
  return Boolean(
    body.nextHearingDate || body.status || body.lastHearingOutcome || body.lastOrder || body.stage || body.orderDate
  );
}

async function syncCase(caseDoc, { manual, userId } = {}) {
  const info = getProviderInfo(caseDoc.court, caseDoc.cnrNumber);

  if (manual && hasManualPayload(manual)) {
    applyStatusToCase(caseDoc, { source: 'manual', cnrNumber: caseDoc.cnrNumber }, manual, userId);
    await caseDoc.save();
    return { needsManual: false, caseDoc, provider: info.provider, info };
  }

  if (!info.automated) {
    return {
      needsManual: true,
      provider: info.provider,
      message: info.message,
      info,
    };
  }

  const fetched = await fetchCaseStatus(caseDoc.cnrNumber);
  if (fetched.needsManual) {
    return {
      needsManual: true,
      provider: fetched.provider || info.provider,
      message: fetched.message,
      info,
    };
  }

  applyStatusToCase(caseDoc, fetched, {}, userId);
  await caseDoc.save();
  return { needsManual: false, caseDoc, provider: info.provider, fetched, info };
}

module.exports = {
  getProviderInfo,
  fetchCaseStatus,
  applyStatusToCase,
  hasManualPayload,
  syncCase,
  mapStatus,
  NotConfiguredError,
  NotFoundError,
  ProviderError,
};
