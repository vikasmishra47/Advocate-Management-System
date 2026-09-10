const RegistryItem = require('../models/RegistryItem');
const Client = require('../models/Client');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const stampDutyService = require('../services/stampDutyService');
const rateTableService = require('../services/rateTableService');
const { REGISTRY_STAGES, defaultChecklist } = require('../utils/constants');
const { logFromRequest } = require('../services/activityLogService');

const populate = { path: 'client', select: 'name email phone' };

const getAll = asyncHandler(async (req, res) => {
  const items = await RegistryItem.find().populate(populate).sort({ updatedAt: -1 });
  res.json({ success: true, data: items });
});

const getById = asyncHandler(async (req, res) => {
  const item = await RegistryItem.findById(req.params.id).populate(populate);
  if (!item) throw new ApiError(404, 'Registry item not found');
  res.json({ success: true, data: item });
});

const create = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.body.client);
  if (!client) throw new ApiError(404, 'Client not found');

  const item = await RegistryItem.create({
    client: req.body.client,
    propertyDescription: req.body.propertyDescription,
    state: req.body.state,
    deedType: req.body.deedType || 'Sale',
    stage: req.body.stage || 'Docs prepared',
    checklist: defaultChecklist(),
  });

  const populated = await RegistryItem.findById(item._id).populate(populate);
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const item = await RegistryItem.findByIdAndUpdate(
    req.params.id,
    {
      client: req.body.client,
      propertyDescription: req.body.propertyDescription,
      state: req.body.state,
      deedType: req.body.deedType,
      stage: req.body.stage,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!item) throw new ApiError(404, 'Registry item not found');
  res.json({ success: true, data: item });
});

const remove = asyncHandler(async (req, res) => {
  const item = await RegistryItem.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Registry item not found');
  res.json({ success: true, data: { id: item._id } });
});

const calculateStampDuty = asyncHandler(async (req, res) => {
  const table = await rateTableService.getTable('stampDuty');
  const result = stampDutyService.calculate(req.body.value, req.body.state, req.body.propertyType, table);
  res.json({ success: true, data: result });
});

const advanceRegistryStage = asyncHandler(async (req, res) => {
  const item = await RegistryItem.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Registry item not found');

  if (req.body.stage) {
    item.stage = req.body.stage;
  } else {
    const index = REGISTRY_STAGES.indexOf(item.stage);
    if (index < REGISTRY_STAGES.length - 1) {
      item.stage = REGISTRY_STAGES[index + 1];
    }
  }

  await item.save();
  const populated = await RegistryItem.findById(item._id).populate(populate);
  await logFromRequest(req, {
    action: `advanced Registry '${populated.propertyDescription}' to ${populated.stage}`,
    targetType: 'registry',
    targetLabel: populated.propertyDescription,
  });
  res.json({ success: true, data: populated });
});

const toggleChecklistItem = asyncHandler(async (req, res) => {
  const item = await RegistryItem.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Registry item not found');

  let entry;
  if (typeof req.body.index === 'number') {
    entry = item.checklist[req.body.index];
  } else if (req.body.item) {
    entry = item.checklist.find((c) => c.item === req.body.item);
  }
  if (!entry) throw new ApiError(404, 'Checklist item not found');

  entry.checked = typeof req.body.checked === 'boolean' ? req.body.checked : !entry.checked;
  await item.save();
  const populated = await RegistryItem.findById(item._id).populate(populate);
  res.json({ success: true, data: populated });
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
  calculateStampDuty,
  advanceRegistryStage,
  toggleChecklistItem,
};
