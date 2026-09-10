const limitationService = require('../services/limitationService');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (_req, res) => {
  const alerts = await limitationService.listAlerts();
  res.json({ success: true, data: alerts });
});

const runCheck = asyncHandler(async (_req, res) => {
  const result = await limitationService.runDailyCheck();
  res.json({ success: true, data: result });
});

module.exports = { list, runCheck };
