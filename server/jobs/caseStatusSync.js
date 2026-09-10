const Case = require('../models/Case');
const { logActivity } = require('../services/activityLogService');
const caseStatusService = require('../services/caseStatusService');

async function runCaseStatusSync() {
  const info = caseStatusService.getProviderInfo();
  if (!info.automated) {
    const reason = info.provider === 'manual' ? 'manual provider active' : `${info.label} is not configured`;
    return { skipped: true, reason, provider: info.provider, updated: 0, failed: 0 };
  }

  const cases = await Case.find({
    cnrNumber: { $exists: true, $nin: [null, ''] },
    status: { $ne: 'Closed' },
  });

  let updated = 0;
  let failed = 0;
  const errors = [];

  for (const item of cases) {
    const before = {
      status: item.status,
      nextHearingDate: item.nextHearingDate ? new Date(item.nextHearingDate).toISOString() : null,
    };
    try {
      const result = await caseStatusService.syncCase(item, { userId: null });
      if (result.needsManual) {
        failed += 1;
        errors.push({ id: item._id, caseNumber: item.caseNumber, message: result.message });
        continue;
      }
      updated += 1;
      const afterStatus = item.status;
      const afterHearing = item.nextHearingDate ? new Date(item.nextHearingDate).toISOString() : null;
      const changes = [];
      if (before.status !== afterStatus) changes.push(`status → ${afterStatus}`);
      if (before.nextHearingDate !== afterHearing) changes.push(`next hearing → ${afterHearing || '—'}`);
      await logActivity({
        actorName: 'System',
        action: `synced case status for '${item.caseNumber}'${changes.length ? ` (${changes.join(', ')})` : ''}`,
        targetType: 'case',
        targetLabel: item.caseNumber,
      });
    } catch (err) {
      failed += 1;
      errors.push({ id: item._id, caseNumber: item.caseNumber, message: err.message });
      console.error(`Case status sync failed for ${item.caseNumber}:`, err.message);
    }
  }

  return { skipped: false, provider: info.provider, scanned: cases.length, updated, failed, errors };
}

module.exports = { runCaseStatusSync };
