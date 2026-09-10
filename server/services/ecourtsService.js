/**
 * Compatibility shim. New code should use caseStatusService.
 * Direct scraping of eCourts is not enabled.
 */

const caseStatusService = require('./caseStatusService');

const NO_OFFICIAL_API =
  'There is no unofficial scrape of eCourts. Use CASE_STATUS_PROVIDER=napix or vendor once credentials exist, or record status by hand.';

async function lookupByCNR(cnr) {
  const result = await caseStatusService.fetchCaseStatus(cnr);
  if (result.needsManual) {
    return {
      available: false,
      source: result.provider || 'manual',
      cnr,
      reason: result.reason || 'no_provider',
      message: result.message || NO_OFFICIAL_API,
    };
  }
  return {
    available: true,
    source: result.source,
    cnr,
    status: result.status,
    nextHearingDate: result.nextHearingDate,
    lastOrder: result.lastHearingOutcome,
    court: result.court,
    stage: result.stage,
  };
}

function applyLookupToCase(caseDoc, lookup, extra = {}) {
  return caseStatusService.applyStatusToCase(caseDoc, lookup, extra);
}

module.exports = { lookupByCNR, applyLookupToCase, NO_OFFICIAL_API };
