const Draft = require('../models/Draft');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const draftGenerationService = require('../services/draftGenerationService');
const { logFromRequest } = require('../services/activityLogService');

const populate = { path: 'linkedCase', select: 'title caseNumber court client', populate: { path: 'client', select: 'name' } };

async function caseContext(caseId) {
  if (!caseId) return null;
  const item = await Case.findById(caseId).populate('client', 'name');
  if (!item) return null;
  return {
    title: item.title,
    caseNumber: item.caseNumber,
    court: item.court,
    clientName: item.client?.name,
  };
}

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  const drafts = await Draft.find(filter).populate(populate).sort({ updatedAt: -1 });
  res.json({ success: true, data: drafts });
});

const getById = asyncHandler(async (req, res) => {
  const draft = await Draft.findById(req.params.id).populate(populate);
  if (!draft) throw new ApiError(404, 'Draft not found');
  res.json({ success: true, data: draft });
});

const create = asyncHandler(async (req, res) => {
  let content = req.body.content || '';
  if (!content && req.body.templateName) {
    content = draftGenerationService.fromTemplate(req.body.templateName, req.body.fields || {});
  }

  const draft = await Draft.create({
    title: req.body.title,
    type: req.body.type || 'template',
    templateName: req.body.templateName,
    linkedCase: req.body.linkedCase || undefined,
    content,
    status: req.body.status || 'Draft',
    createdBy: req.user._id,
  });

  const populated = await Draft.findById(draft._id).populate(populate);
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const previous = await Draft.findById(req.params.id);
  if (!previous) throw new ApiError(404, 'Draft not found');

  const draft = await Draft.findByIdAndUpdate(
    req.params.id,
    {
      title: req.body.title,
      content: req.body.content,
      status: req.body.status,
      linkedCase: req.body.linkedCase || undefined,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!draft) throw new ApiError(404, 'Draft not found');

  if (req.body.status === 'Reviewed' && previous.status !== 'Reviewed') {
    await logFromRequest(req, {
      action: `marked Draft '${draft.title}' as Reviewed`,
      targetType: 'draft',
      targetLabel: draft.title,
    });
  }

  res.json({ success: true, data: draft });
});

const remove = asyncHandler(async (req, res) => {
  const draft = await Draft.findByIdAndDelete(req.params.id);
  if (!draft) throw new ApiError(404, 'Draft not found');
  res.json({ success: true, data: { id: draft._id } });
});

const generateAIDraft = asyncHandler(async (req, res) => {
  const facts = req.body.facts;
  const linkedCase = req.body.linkedCase || req.body.caseId;
  const context = await caseContext(linkedCase);
  const { content, provider, model } = await draftGenerationService.generateFromFactsWithAI({
    facts,
    caseContext: context,
  });

  if (req.params.id) {
    const existing = await Draft.findByIdAndUpdate(
      req.params.id,
      { content, type: 'ai-generated', status: 'Draft' },
      { new: true, runValidators: true }
    ).populate(populate);
    if (!existing) throw new ApiError(404, 'Draft not found');
    return res.json({ success: true, data: existing, meta: { provider, model } });
  }

  const snippet = (facts || '').slice(0, 32).trim() || 'Untitled';
  const draft = await Draft.create({
    title: req.body.title || `AI draft — ${snippet}`,
    type: 'ai-generated',
    linkedCase: linkedCase || undefined,
    content,
    status: 'Draft',
    createdBy: req.user._id,
  });

  const populated = await Draft.findById(draft._id).populate(populate);
  res.status(201).json({ success: true, data: populated, meta: { provider, model } });
});

module.exports = { getAll, getById, create, update, remove, generateAIDraft };
