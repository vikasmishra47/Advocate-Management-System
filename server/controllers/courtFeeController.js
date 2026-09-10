const courtFeeService = require('../services/courtFeeService');
const rateTableService = require('../services/rateTableService');
const asyncHandler = require('../utils/asyncHandler');

const calculate = asyncHandler(async (req, res) => {
  const table = await rateTableService.getTable('courtFee');
  const result = courtFeeService.calculate(req.body.claimValue, req.body.state, req.body.suitType, table);
  res.json({ success: true, data: result });
});

module.exports = { calculate };
