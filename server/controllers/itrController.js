const ITRFiling = require('../models/ITRFiling');
const Client = require('../models/Client');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const incomeTaxService = require('../services/incomeTaxService');
const rateTableService = require('../services/rateTableService');
const { ITR_STAGES, defaultItrChecklist } = require('../utils/constants');
const { logFromRequest } = require('../services/activityLogService');

const populate = [
  { path: 'client', select: 'name email phone' },
  { path: 'assignedTo', select: 'name email role' },
];

function noonUtc(value) {
  if (!value) return null;
  const day = String(value).slice(0, 10);
  return new Date(`${day}T12:00:00.000Z`);
}

const getAll = asyncHandler(async (req, res) => {
  const filings = await ITRFiling.find().populate(populate).sort({ dueDate: 1, updatedAt: -1 });
  res.json({ success: true, data: filings });
});

const getById = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findById(req.params.id).populate(populate);
  if (!filing) throw new ApiError(404, 'ITR filing not found');
  res.json({ success: true, data: filing });
});

const create = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.body.client);
  if (!client) throw new ApiError(404, 'Client not found');

  const filing = await ITRFiling.create({
    client: req.body.client,
    assessmentYear: req.body.assessmentYear,
    itrType: req.body.itrType,
    stage: req.body.stage || 'Docs pending',
    dueDate: noonUtc(req.body.dueDate),
    filedDate: req.body.filedDate ? noonUtc(req.body.filedDate) : null,
    refundAmount: req.body.refundAmount != null && req.body.refundAmount !== '' ? req.body.refundAmount : null,
    notes: req.body.notes || '',
    assignedTo: req.body.assignedTo || null,
    checklist: defaultItrChecklist(),
  });

  const populated = await ITRFiling.findById(filing._id).populate(populate);
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findByIdAndUpdate(
    req.params.id,
    {
      client: req.body.client,
      assessmentYear: req.body.assessmentYear,
      itrType: req.body.itrType,
      stage: req.body.stage,
      dueDate: req.body.dueDate ? noonUtc(req.body.dueDate) : undefined,
      filedDate: req.body.filedDate ? noonUtc(req.body.filedDate) : req.body.filedDate === null ? null : undefined,
      refundAmount: req.body.refundAmount,
      notes: req.body.notes,
      assignedTo: req.body.assignedTo,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!filing) throw new ApiError(404, 'ITR filing not found');
  res.json({ success: true, data: filing });
});

const remove = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findByIdAndDelete(req.params.id);
  if (!filing) throw new ApiError(404, 'ITR filing not found');
  res.json({ success: true, data: { id: filing._id } });
});

const advanceStage = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findById(req.params.id);
  if (!filing) throw new ApiError(404, 'ITR filing not found');

  if (req.body.stage) {
    filing.stage = req.body.stage;
  } else {
    const index = ITR_STAGES.indexOf(filing.stage);
    if (index < ITR_STAGES.length - 1) {
      filing.stage = ITR_STAGES[index + 1];
    }
  }

  if (filing.stage === 'Filed' && !filing.filedDate) {
    filing.filedDate = new Date();
  }

  await filing.save();
  const populated = await ITRFiling.findById(filing._id).populate(populate);
  await logFromRequest(req, {
    action: `advanced ITR ${populated.itrType} for ${populated.client?.name || 'client'} to ${populated.stage}`,
    targetType: 'itr',
    targetLabel: `${populated.client?.name || 'Client'} — ${populated.itrType}`,
  });
  res.json({ success: true, data: populated });
});

const toggleChecklistItem = asyncHandler(async (req, res) => {
  const filing = await ITRFiling.findById(req.params.id);
  if (!filing) throw new ApiError(404, 'ITR filing not found');

  let entry;
  if (typeof req.body.index === 'number') {
    entry = filing.checklist[req.body.index];
  } else if (req.body.item) {
    entry = filing.checklist.find((c) => c.item === req.body.item);
  }
  if (!entry) throw new ApiError(404, 'Checklist item not found');

  entry.checked = typeof req.body.checked === 'boolean' ? req.body.checked : !entry.checked;
  await filing.save();
  const populated = await ITRFiling.findById(filing._id).populate(populate);
  res.json({ success: true, data: populated });
});

const calculateTax = asyncHandler(async (req, res) => {
  const table = await rateTableService.getTable('incomeTax');
  const result = incomeTaxService.calculate(
    req.body.income,
    req.body.regime,
    req.body.financialYear,
    {
      section80C: req.body.section80C ?? req.body.deductions?.section80C,
      section80D: req.body.section80D ?? req.body.deductions?.section80D,
      hra: req.body.hra ?? req.body.deductions?.hra,
      standardDeduction: req.body.standardDeduction ?? req.body.deductions?.standardDeduction,
    },
    table
  );
  res.json({ success: true, data: result });
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
  advanceStage,
  toggleChecklistItem,
  calculateTax,
};
