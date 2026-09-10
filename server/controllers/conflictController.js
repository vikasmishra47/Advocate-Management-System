const conflictCheckService = require('../services/conflictCheckService');
const asyncHandler = require('../utils/asyncHandler');

const check = asyncHandler(async (req, res) => {
  const result = await conflictCheckService.check({
    name: req.body.name,
    opposingParty: req.body.opposingParty,
  });
  res.json({ success: true, data: result });
});

module.exports = { check };
