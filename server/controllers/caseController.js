const Case = require('../models/Case');
const Client = require('../models/Client');
const Hearing = require('../models/Hearing');
const Task = require('../models/Task');
const TaskTemplate = require('../models/TaskTemplate');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { logFromRequest } = require('../services/activityLogService');
const caseStatusService = require('../services/caseStatusService');
const { noonUtc } = require('../utils/dates');

const populate = [
  { path: 'client', select: 'name email phone' },
  { path: 'assignedTo', select: 'name email role' },
  { path: 'lastSyncedBy', select: 'name email' },
];

function casePayload(body, userId, { isCreate = false } = {}) {
  const payload = {
    title: body.title,
    caseNumber: body.caseNumber,
    client: body.client,
    court: body.court,
    status: body.status || (isCreate ? 'Pending' : undefined),
    filingDate: body.filingDate,
    nextHearingDate: body.nextHearingDate || undefined,
    notes: body.notes,
    assignedTo: body.assignedTo || (isCreate ? userId : undefined),
    cnrNumber: body.cnrNumber,
    opposingParty: body.opposingParty,
    caseType: body.caseType,
    caseOutcome: body.caseOutcome,
    limitationDate: body.limitationDate ? noonUtc(body.limitationDate) : body.limitationDate === null ? null : undefined,
    limitationDescription: body.limitationDescription,
  };
  Object.keys(payload).forEach((key) => {
    if (payload[key] === undefined) delete payload[key];
  });
  return payload;
}

async function applyTemplate(caseId, templateId, fallbackAssignee) {
  if (!templateId) return;
  const template = await TaskTemplate.findById(templateId);
  if (!template) return;
  const docs = template.items.map((item) => ({
    case: caseId,
    label: item.label,
    assignedTo: item.defaultAssignee || fallbackAssignee || undefined,
    completed: false,
  }));
  if (docs.length) await Task.insertMany(docs);
}

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.court && req.query.court !== 'all') filter.court = req.query.court;
  if (req.query.client && req.query.client !== 'all') filter.client = req.query.client;
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  if (req.query.outcome && req.query.outcome !== 'all') filter.caseOutcome = req.query.outcome;

  const cases = await Case.find(filter).populate(populate).sort({ updatedAt: -1 });
  res.json({ success: true, data: cases });
});

async function toCaseDetail(id) {
  const item = await Case.findById(id).populate(populate);
  if (!item) return null;
  const hearings = await Hearing.find({ case: item._id }).sort({ date: 1 });
  const tasks = await Task.find({ case: item._id }).populate({ path: 'assignedTo', select: 'name' }).sort({ createdAt: 1 });
  return { ...item.toObject(), hearings, tasks };
}

const getById = asyncHandler(async (req, res) => {
  const data = await toCaseDetail(req.params.id);
  if (!data) throw new ApiError(404, 'Case not found');
  res.json({ success: true, data });
});

const create = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.body.client);
  if (!client) throw new ApiError(404, 'Client not found');

  const item = await Case.create(casePayload(req.body, req.user._id, { isCreate: true }));

  client.linkedCases.push(item._id);
  await client.save();

  if (item.nextHearingDate) {
    const d = new Date(item.nextHearingDate);
    const time =
      d.getHours() || d.getMinutes()
        ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
        : '10:30';
    await Hearing.create({
      case: item._id,
      date: d,
      time,
      court: item.court,
      notes: 'Auto-created from case filing',
    });
  }

  await applyTemplate(item._id, req.body.taskTemplate, item.assignedTo);

  const populated = await Case.findById(item._id).populate(populate);
  await logFromRequest(req, {
    action: `created case '${item.title}'`,
    targetType: 'case',
    targetLabel: item.caseNumber || item.title,
  });
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const item = await Case.findByIdAndUpdate(req.params.id, casePayload(req.body, req.user._id), {
    new: true,
    runValidators: true,
  }).populate(populate);
  if (!item) throw new ApiError(404, 'Case not found');
  res.json({ success: true, data: item });
});

const updateStatus = asyncHandler(async (req, res) => {
  const patch = { status: req.body.status };
  if (req.body.caseOutcome) patch.caseOutcome = req.body.caseOutcome;
  const item = await Case.findByIdAndUpdate(req.params.id, patch, { new: true, runValidators: true }).populate(populate);
  if (!item) throw new ApiError(404, 'Case not found');
  res.json({ success: true, data: item });
});

const getStatusProvider = asyncHandler(async (req, res) => {
  const item = await Case.findById(req.params.id).select('court cnrNumber lastSyncedAt lastSyncedBy');
  if (!item) throw new ApiError(404, 'Case not found');
  const info = caseStatusService.getProviderInfo(item.court, item.cnrNumber);
  res.json({
    success: true,
    data: {
      ...info,
      lastSyncedAt: item.lastSyncedAt || null,
      lastSyncedBy: item.lastSyncedBy || null,
    },
  });
});

const syncStatus = asyncHandler(async (req, res) => {
  const item = await Case.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Case not found');

  const info = caseStatusService.getProviderInfo(item.court, item.cnrNumber);
  const tryingRemote = !caseStatusService.hasManualPayload(req.body) && info.automated;
  if (tryingRemote && !item.cnrNumber) {
    throw new ApiError(422, 'Add a CNR number before refreshing from the case-status provider');
  }

  const result = await caseStatusService.syncCase(item, {
    manual: caseStatusService.hasManualPayload(req.body) ? req.body : null,
    userId: req.user._id,
  });

  if (result.needsManual) {
    return res.json({
      success: true,
      data: {
        needsManual: true,
        provider: result.provider,
        message: result.message,
        info: result.info || info,
        case: await toCaseDetail(item._id),
      },
    });
  }

  await logFromRequest(req, {
    action: `synced case status for '${item.caseNumber}'`,
    targetType: 'case',
    targetLabel: item.caseNumber,
  });

  const detail = await toCaseDetail(item._id);
  res.json({
    success: true,
    data: {
      ...detail,
      provider: result.provider,
      fetched: result.fetched || null,
    },
  });
});

const remove = asyncHandler(async (req, res) => {
  const item = await Case.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Case not found');
  await Client.updateMany({ linkedCases: item._id }, { $pull: { linkedCases: item._id } });
  await Hearing.deleteMany({ case: item._id });
  await Task.deleteMany({ case: item._id });
  res.json({ success: true, data: { id: item._id } });
});

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  getStatusProvider,
  syncStatus,
  refreshEcourts: syncStatus,
  remove,
};
