const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../utils/asyncHandler');

const getRecent = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const items = await ActivityLog.find()
    .populate({ path: 'actor', select: 'name' })
    .sort({ timestamp: -1 })
    .limit(limit);
  res.json({ success: true, data: items });
});

module.exports = { getRecent };
