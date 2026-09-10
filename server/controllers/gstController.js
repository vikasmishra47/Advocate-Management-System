const GSTFiling = require('../models/GSTFiling');
const Client = require('../models/Client');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const gstService = require('../services/gstService');
const { GST_STAGES, defaultGstChecklist } = require('../utils/constants');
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
  const filings = await GSTFiling.find().populate(populate).sort({ dueDate: 1, updatedAt: -1 });
  res.json({ success: true, data: filings });
});

const getById = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findById(req.params.id).populate(populate);
  if (!filing) throw new ApiError(404, 'GST filing not found');
  res.json({ success: true, data: filing });
});

const create = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.body.client);
  if (!client) throw new ApiError(404, 'Client not found');

  const filing = await GSTFiling.create({
    client: req.body.client,
    gstin: req.body.gstin,
    periodType: req.body.periodType,
    period: req.body.period,
    returnType: req.body.returnType,
    stage: req.body.stage || 'Data pending',
    dueDate: noonUtc(req.body.dueDate),
    filedDate: req.body.filedDate ? noonUtc(req.body.filedDate) : null,
    taxPayable: req.body.taxPayable != null && req.body.taxPayable !== '' ? req.body.taxPayable : null,
    notes: req.body.notes || '',
    assignedTo: req.body.assignedTo || null,
    checklist: defaultGstChecklist(),
  });

  const populated = await GSTFiling.findById(filing._id).populate(populate);
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findByIdAndUpdate(
    req.params.id,
    {
      client: req.body.client,
      gstin: req.body.gstin,
      periodType: req.body.periodType,
      period: req.body.period,
      returnType: req.body.returnType,
      stage: req.body.stage,
      dueDate: req.body.dueDate ? noonUtc(req.body.dueDate) : undefined,
      filedDate: req.body.filedDate ? noonUtc(req.body.filedDate) : req.body.filedDate === null ? null : undefined,
      taxPayable: req.body.taxPayable,
      notes: req.body.notes,
      assignedTo: req.body.assignedTo,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!filing) throw new ApiError(404, 'GST filing not found');
  res.json({ success: true, data: filing });
});

const remove = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findByIdAndDelete(req.params.id);
  if (!filing) throw new ApiError(404, 'GST filing not found');
  res.json({ success: true, data: { id: filing._id } });
});

const advanceStage = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findById(req.params.id);
  if (!filing) throw new ApiError(404, 'GST filing not found');

  if (req.body.stage) {
    filing.stage = req.body.stage;
  } else {
    const index = GST_STAGES.indexOf(filing.stage);
    if (index < GST_STAGES.length - 1) {
      filing.stage = GST_STAGES[index + 1];
    }
  }

  if (filing.stage === 'Filed' && !filing.filedDate) {
    filing.filedDate = new Date();
  }

  await filing.save();
  const populated = await GSTFiling.findById(filing._id).populate(populate);
  await logFromRequest(req, {
    action: `advanced GST ${populated.returnType} for ${populated.client?.name || 'client'} to ${populated.stage}`,
    targetType: 'gst',
    targetLabel: `${populated.client?.name || 'Client'} — ${populated.returnType}`,
  });
  res.json({ success: true, data: populated });
});

const toggleChecklistItem = asyncHandler(async (req, res) => {
  const filing = await GSTFiling.findById(req.params.id);
  if (!filing) throw new ApiError(404, 'GST filing not found');

  let entry;
  if (typeof req.body.index === 'number') {
    entry = filing.checklist[req.body.index];
  } else if (req.body.item) {
    entry = filing.checklist.find((c) => c.item === req.body.item);
  }
  if (!entry) throw new ApiError(404, 'Checklist item not found');

  entry.checked = typeof req.body.checked === 'boolean' ? req.body.checked : !entry.checked;
  await filing.save();
  const populated = await GSTFiling.findById(filing._id).populate(populate);
  res.json({ success: true, data: populated });
});

const calculateLiability = asyncHandler(async (req, res) => {
  const result = gstService.calculateLiability(req.body.taxableValue, req.body.rateSlab, req.body.inputTaxCredit);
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
  calculateLiability,
};
