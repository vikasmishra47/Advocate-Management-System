const Case = require('../models/Case');
const Hearing = require('../models/Hearing');
const Draft = require('../models/Draft');
const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { isGeminiConfigured, getGeminiModel } = require('../services/geminiService');
const aiAssistantService = require('../services/aiAssistantService');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractKeywords(question) {
  const stopWords = new Set([
    'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'has', 'have', 'was',
    'what', 'when', 'where', 'who', 'which', 'how', 'with', 'from', 'this', 'that', 'about',
    'mere', 'mera', 'meri', 'kya', 'hai', 'hain', 'ka', 'ki', 'ke', 'se', 'me', 'ko', 'aur',
    'is', 'in', 'on', 'of', 'to', 'show', 'list', 'find', 'tell', 'pending', 'case', 'cases',
  ]);
  return String(question || '')
    .toLowerCase()
    .split(/[^a-z0-9/-]+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w))
    .slice(0, 6);
}

const getStatus = asyncHandler(async (_req, res) => {
  const configured = isGeminiConfigured();
  res.json({
    success: true,
    data: {
      configured,
      provider: configured ? 'gemini' : 'fallback',
      model: configured ? getGeminiModel() : null,
      features: [
        'draft-generation',
        'document-summarizer',
        'hearing-prep-checklist',
        'client-update-drafter',
        'case-qa',
      ],
    },
  });
});

const summarize = asyncHandler(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) throw new ApiError(422, 'text is required');
  const title = req.body.title ? String(req.body.title).trim() : '';

  const { data, provider, model } = await aiAssistantService.summarizeDocument({ text, title });
  res.json({ success: true, data, meta: { provider, model } });
});

const hearingPrep = asyncHandler(async (req, res) => {
  const caseId = req.body.caseId || req.body.linkedCase;
  let caseContext = null;
  let targetCase = null;

  if (caseId) {
    targetCase = await Case.findById(caseId).populate('client', 'name');
    if (!targetCase) throw new ApiError(404, 'Case not found');
    caseContext = {
      title: targetCase.title,
      caseNumber: targetCase.caseNumber,
      caseType: targetCase.caseType,
      court: targetCase.court,
      status: targetCase.status,
      notes: targetCase.notes,
      clientName: targetCase.client?.name,
    };
  } else {
    caseContext = {
      title: req.body.title,
      caseNumber: req.body.caseNumber,
      caseType: req.body.caseType || 'Civil',
      court: req.body.court,
      status: req.body.status || 'Pending',
      notes: req.body.notes,
    };
  }

  const hearingDate = req.body.hearingDate || targetCase?.nextHearingDate || null;
  const { data, provider, model } = await aiAssistantService.generateHearingPrep({
    caseContext,
    hearingDate,
    notes: req.body.notes,
  });

  let createdTasks = [];
  if (req.body.createTasks && targetCase) {
    const docs = data.tasks.map((t) => ({
      case: targetCase._id,
      label: t.label,
      assignedTo: targetCase.assignedTo || req.user._id,
      dueDate: t.dueDate ? new Date(t.dueDate) : undefined,
    }));
    createdTasks = await Task.insertMany(docs);
  }

  res.json({
    success: true,
    data: { ...data, createdTasks },
    meta: { provider, model },
  });
});

const clientUpdate = asyncHandler(async (req, res) => {
  const caseId = req.body.caseId || req.body.linkedCase;
  let caseContext = {
    title: req.body.title,
    caseNumber: req.body.caseNumber,
    court: req.body.court,
    clientName: req.body.clientName,
  };
  let nextHearingDate = req.body.nextHearingDate || null;

  if (caseId) {
    const item = await Case.findById(caseId).populate('client', 'name');
    if (!item) throw new ApiError(404, 'Case not found');
    caseContext = {
      title: item.title,
      caseNumber: item.caseNumber,
      court: item.court,
      clientName: item.client?.name || req.body.clientName,
    };
    if (!nextHearingDate) nextHearingDate = item.nextHearingDate;
  }

  const update = String(req.body.update || '').trim();
  if (!update) throw new ApiError(422, 'update is required');

  const { data, provider, model } = await aiAssistantService.draftClientUpdate({
    caseContext,
    update,
    channel: req.body.channel,
    language: req.body.language,
    nextHearingDate,
  });

  res.json({ success: true, data, meta: { provider, model } });
});

const ask = asyncHandler(async (req, res) => {
  const question = String(req.body.question || '').trim();
  if (!question) throw new ApiError(422, 'question is required');

  const keywords = extractKeywords(question);
  const pattern = keywords.length ? new RegExp(keywords.map(escapeRegex).join('|'), 'i') : null;

  const caseFilter = pattern
    ? { $or: [{ title: pattern }, { caseNumber: pattern }, { notes: pattern }, { opposingParty: pattern }, { status: pattern }] }
    : {};
  const hearingFilter = pattern ? { $or: [{ notes: pattern }, { outcome: pattern }, { status: pattern }] } : {};
  const draftFilter = pattern ? { $or: [{ title: pattern }, { content: pattern }] } : {};

  const [cases, hearings, drafts] = await Promise.all([
    Case.find(caseFilter).populate('client', 'name').sort({ updatedAt: -1 }).limit(5).lean(),
    Hearing.find(hearingFilter).populate('case', 'title caseNumber').sort({ date: -1 }).limit(4).lean(),
    Draft.find(draftFilter).sort({ updatedAt: -1 }).limit(3).lean(),
  ]);

  const records = [
    ...cases.map((c) => ({
      id: String(c._id),
      type: 'Case',
      title: `${c.title} (${c.caseNumber})`,
      snippet: `Client: ${c.client?.name || '—'} | Court: ${c.court} | Status: ${c.status}${c.nextHearingDate ? ` | Next Hearing: ${new Date(c.nextHearingDate).toLocaleDateString('en-IN')}` : ''}${c.notes ? ` | Notes: ${c.notes.slice(0, 160)}` : ''}`,
    })),
    ...hearings.map((h) => ({
      id: String(h._id),
      type: 'Hearing',
      title: `${h.case?.title || 'Case'} — ${new Date(h.date).toLocaleDateString('en-IN')} ${h.time}`,
      snippet: `Court: ${h.court} | Status: ${h.status}${h.outcome ? ` | Outcome: ${h.outcome}` : ''}${h.notes ? ` | Notes: ${h.notes.slice(0, 140)}` : ''}`,
    })),
    ...drafts.map((d) => ({
      id: String(d._id),
      type: 'Draft',
      title: d.title,
      snippet: `Type: ${d.type} | Status: ${d.status} | Preview: ${String(d.content || '').slice(0, 140).replace(/\s+/g, ' ')}`,
    })),
  ];

  const { data, provider, model } = await aiAssistantService.answerCaseQuestion({ question, records });
  res.json({ success: true, data, meta: { provider, model } });
});

module.exports = { getStatus, summarize, hearingPrep, clientUpdate, ask };
