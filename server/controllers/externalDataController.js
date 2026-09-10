const asyncHandler = require('../utils/asyncHandler');
const ifscService = require('../services/externalData/ifscService');
const gstinService = require('../services/externalData/gstinService');
const mcaService = require('../services/externalData/mcaService');
const udyamService = require('../services/externalData/udyamService');
const judgmentSearchService = require('../services/externalData/judgmentSearchService');
const researchProvider = require('../services/externalData/commercialResearchProvider');
const { parseFilters, recordSearch } = require('./researchController');

const status = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: {
      ifsc: ifscService.getProviderInfo(),
      gstin: gstinService.getProviderInfo(),
      mca: mcaService.getProviderInfo(),
      udyam: udyamService.getProviderInfo(),
      judgments: judgmentSearchService.getProviderInfo(),
      research: researchProvider.getProviderInfo(),
    },
  });
});

const lookupIfsc = asyncHandler(async (req, res) => {
  const data = await ifscService.lookupIFSC(req.params.code);
  res.json({ success: true, data });
});

const verifyGstin = asyncHandler(async (req, res) => {
  const data = await gstinService.verifyGSTIN(req.params.gstin);
  res.json({ success: true, data });
});

const lookupMca = asyncHandler(async (req, res) => {
  const data = await mcaService.lookupCompany(req.params.cin);
  res.json({ success: true, data });
});

const verifyUdyam = asyncHandler(async (req, res) => {
  const data = await udyamService.verifyUdyam(req.params.number);
  res.json({ success: true, data });
});

const searchJudgments = asyncHandler(async (req, res) => {
  const filters = parseFilters(req.query);
  const data = await judgmentSearchService.searchJudgments(req.query.q, filters);
  await recordSearch(req.user?._id, String(req.query.q || '').trim(), filters, data.results?.length || 0);
  res.json({ success: true, data });
});

module.exports = {
  status,
  lookupIfsc,
  verifyGstin,
  lookupMca,
  verifyUdyam,
  searchJudgments,
};
