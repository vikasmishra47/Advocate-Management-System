const SavedResearch = require('../models/SavedResearch');
const CaseAnnotation = require('../models/CaseAnnotation');
const SearchHistory = require('../models/SearchHistory');
const StatuteReference = require('../models/StatuteReference');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const researchProvider = require('../services/externalData/commercialResearchProvider');
const HIGHLIGHT_COLORS = CaseAnnotation.HIGHLIGHT_COLORS || ['gold', 'amber', 'sage'];

const HISTORY_CAP = 50;
const populateLinkedCase = { path: 'linkedCase', select: 'title caseNumber court' };
const populateStatutes = { path: 'relatedCaseIds', select: 'title caseNumber court caseType' };

function parseList(value) {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.flatMap(parseList);
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseFilters(query = {}) {
  const courts = parseList(query.courts);
  if (!courts.length && query.court && query.court !== 'all') courts.push(query.court);
  const actsCited = parseList(query.actsCited);
  return {
    court: courts[0] || query.court || undefined,
    courts,
    dateFrom: query.dateFrom || undefined,
    dateTo: query.dateTo || undefined,
    judge: query.judge ? String(query.judge).trim() : undefined,
    actsCited,
    party: query.party ? String(query.party).trim() : undefined,
    caseType: query.caseType ? String(query.caseType).trim() : undefined,
  };
}

async function trimHistory(userId) {
  const extra = await SearchHistory.find({ user: userId }).sort({ searchedAt: -1 }).skip(HISTORY_CAP).select('_id');
  if (extra.length) {
    await SearchHistory.deleteMany({ _id: { $in: extra.map((row) => row._id) } });
  }
}

const getStatus = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: researchProvider.getProviderInfo() });
});

const listHistory = asyncHandler(async (req, res) => {
  const rows = await SearchHistory.find({ user: req.user._id }).sort({ searchedAt: -1 }).limit(HISTORY_CAP);
  res.json({ success: true, data: rows });
});

const recordSearch = async (userId, query, filters, resultCount) => {
  if (!userId || !query) return;
  await SearchHistory.create({
    user: userId,
    query,
    filters: filters || {},
    resultCount: resultCount || 0,
    searchedAt: new Date(),
  });
  await trimHistory(userId);
};

const listSaved = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.linkedCase) filter.linkedCase = req.query.linkedCase;
  const rows = await SavedResearch.find(filter).populate(populateLinkedCase).sort({ updatedAt: -1 });
  res.json({ success: true, data: rows });
});

const getSaved = asyncHandler(async (req, res) => {
  const item = await SavedResearch.findOne({ _id: req.params.id, user: req.user._id }).populate(populateLinkedCase);
  if (!item) throw new ApiError(404, 'Saved research not found');
  res.json({ success: true, data: item });
});

const createSaved = asyncHandler(async (req, res) => {
  const created = await SavedResearch.create({
    user: req.user._id,
    title: req.body.title,
    linkedCase: req.body.linkedCase || null,
    items: Array.isArray(req.body.items) ? req.body.items : [],
  });
  const populated = await SavedResearch.findById(created._id).populate(populateLinkedCase);
  res.status(201).json({ success: true, data: populated });
});

const updateSaved = asyncHandler(async (req, res) => {
  const item = await SavedResearch.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    {
      ...(req.body.title != null ? { title: req.body.title } : {}),
      ...(req.body.linkedCase !== undefined ? { linkedCase: req.body.linkedCase || null } : {}),
      ...(Array.isArray(req.body.items) ? { items: req.body.items } : {}),
    },
    { new: true, runValidators: true }
  ).populate(populateLinkedCase);
  if (!item) throw new ApiError(404, 'Saved research not found');
  res.json({ success: true, data: item });
});

const removeSaved = asyncHandler(async (req, res) => {
  const item = await SavedResearch.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!item) throw new ApiError(404, 'Saved research not found');
  res.json({ success: true, data: { id: item._id } });
});

function itemFromBody(body = {}) {
  return {
    citation: body.citation || '',
    title: body.title,
    court: body.court || '',
    date: body.date || '',
    sourceUrl: body.sourceUrl || body.pdfUrl || '',
    directPdfUrl: body.directPdfUrl || '',
    inAppViewable: Boolean(body.inAppViewable),
    notes: body.notes || '',
    addedAt: new Date(),
  };
}

const addSavedItem = asyncHandler(async (req, res) => {
  if (!req.body?.title) throw new ApiError(422, 'A title is required to save this result');
  const parent = await SavedResearch.findOne({ _id: req.params.id, user: req.user._id });
  if (!parent) throw new ApiError(404, 'Saved research not found');
  parent.items.push(itemFromBody(req.body));
  await parent.save();
  const populated = await SavedResearch.findById(parent._id).populate(populateLinkedCase);
  res.status(201).json({ success: true, data: populated });
});

const removeSavedItem = asyncHandler(async (req, res) => {
  const parent = await SavedResearch.findOne({ _id: req.params.id, user: req.user._id });
  if (!parent) throw new ApiError(404, 'Saved research not found');
  const before = parent.items.length;
  parent.items = parent.items.filter((row) => String(row._id) !== String(req.params.itemId));
  if (parent.items.length === before) throw new ApiError(404, 'Saved item not found');
  await parent.save();
  const populated = await SavedResearch.findById(parent._id).populate(populateLinkedCase);
  res.json({ success: true, data: populated });
});

const reorderSavedItems = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.itemIds) ? req.body.itemIds.map(String) : [];
  const parent = await SavedResearch.findOne({ _id: req.params.id, user: req.user._id });
  if (!parent) throw new ApiError(404, 'Saved research not found');
  const byId = new Map(parent.items.map((row) => [String(row._id), row]));
  const next = [];
  ids.forEach((id) => {
    const row = byId.get(id);
    if (row) {
      next.push(row);
      byId.delete(id);
    }
  });
  byId.forEach((row) => next.push(row));
  parent.items = next;
  await parent.save();
  const populated = await SavedResearch.findById(parent._id).populate(populateLinkedCase);
  res.json({ success: true, data: populated });
});

const getAnnotations = asyncHandler(async (req, res) => {
  const documentUrl = String(req.query.documentUrl || '').trim();
  if (!documentUrl) throw new ApiError(422, 'documentUrl is required');
  const doc = await CaseAnnotation.findOne({ user: req.user._id, documentUrl });
  res.json({
    success: true,
    data: doc || { documentUrl, highlights: [] },
  });
});

const upsertAnnotations = asyncHandler(async (req, res) => {
  const documentUrl = String(req.body.documentUrl || '').trim();
  if (!documentUrl) throw new ApiError(422, 'documentUrl is required');
  const highlights = Array.isArray(req.body.highlights)
    ? req.body.highlights
        .filter((h) => h && String(h.text || '').trim())
        .map((h) => ({
          text: String(h.text).trim(),
          pageNumber: Number(h.pageNumber) > 0 ? Number(h.pageNumber) : 1,
          color: HIGHLIGHT_COLORS.includes(h.color) ? h.color : 'gold',
          note: h.note ? String(h.note).trim() : '',
          createdAt: h.createdAt || new Date(),
        }))
    : [];

  const doc = await CaseAnnotation.findOneAndUpdate(
    { user: req.user._id, documentUrl },
    { user: req.user._id, documentUrl, highlights },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, data: doc });
});

const listStatutes = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.act) filter.actName = req.query.act;
  const rows = await StatuteReference.find(filter).populate(populateStatutes).sort({ actName: 1, sectionNumber: 1 });
  res.json({ success: true, data: rows });
});

const getStatute = asyncHandler(async (req, res) => {
  const item = await StatuteReference.findById(req.params.id).populate(populateStatutes);
  if (!item) throw new ApiError(404, 'Statute section not found');
  res.json({ success: true, data: item });
});

const createStatute = asyncHandler(async (req, res) => {
  const created = await StatuteReference.create({
    actName: req.body.actName,
    sectionNumber: req.body.sectionNumber,
    sectionTitle: req.body.sectionTitle || '',
    sectionText: req.body.sectionText || '',
    relatedCaseIds: req.body.relatedCaseIds || [],
  });
  const populated = await StatuteReference.findById(created._id).populate(populateStatutes);
  res.status(201).json({ success: true, data: populated });
});

const updateStatute = asyncHandler(async (req, res) => {
  const item = await StatuteReference.findByIdAndUpdate(
    req.params.id,
    {
      ...(req.body.actName != null ? { actName: req.body.actName } : {}),
      ...(req.body.sectionNumber != null ? { sectionNumber: req.body.sectionNumber } : {}),
      ...(req.body.sectionTitle != null ? { sectionTitle: req.body.sectionTitle } : {}),
      ...(req.body.sectionText != null ? { sectionText: req.body.sectionText } : {}),
      ...(req.body.relatedCaseIds ? { relatedCaseIds: req.body.relatedCaseIds } : {}),
    },
    { new: true, runValidators: true }
  ).populate(populateStatutes);
  if (!item) throw new ApiError(404, 'Statute section not found');
  res.json({ success: true, data: item });
});

const getMetadata = asyncHandler(async (req, res) => {
  const data = await researchProvider.getMetadata(req.query.caseId);
  res.json({ success: true, data });
});

const getCitedBy = asyncHandler(async (req, res) => {
  const data = await researchProvider.getCitedBy(req.query.caseId);
  res.json({ success: true, data });
});

const getCites = asyncHandler(async (req, res) => {
  const data = await researchProvider.getCites(req.query.caseId);
  res.json({ success: true, data });
});

module.exports = {
  parseFilters,
  recordSearch,
  getStatus,
  listHistory,
  listSaved,
  getSaved,
  createSaved,
  updateSaved,
  removeSaved,
  addSavedItem,
  removeSavedItem,
  reorderSavedItems,
  getAnnotations,
  upsertAnnotations,
  listStatutes,
  getStatute,
  createStatute,
  updateStatute,
  getMetadata,
  getCitedBy,
  getCites,
};
