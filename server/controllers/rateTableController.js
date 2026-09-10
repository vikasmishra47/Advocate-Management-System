const asyncHandler = require('../utils/asyncHandler');
const { logFromRequest } = require('../services/activityLogService');
const rateTableService = require('../services/rateTableService');

const getAll = asyncHandler(async (_req, res) => {
  const data = await rateTableService.getAllTables();
  res.json({ success: true, data });
});

const getByKey = asyncHandler(async (req, res) => {
  const data = await rateTableService.getTable(req.params.key);
  res.json({ success: true, data });
});

const update = asyncHandler(async (req, res) => {
  const data = await rateTableService.updateTable(
    req.params.key,
    { rates: req.body.rates, sourceNote: req.body.sourceNote },
    req.user._id
  );
  await logFromRequest(req, {
    action: `updated ${data.label} rates`,
    targetType: 'rate-table',
    targetLabel: data.label,
  });
  res.json({ success: true, data });
});

module.exports = { getAll, getByKey, update };
