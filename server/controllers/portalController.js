const Case = require('../models/Case');
const DocumentFile = require('../models/DocumentFile');
const Hearing = require('../models/Hearing');
const Client = require('../models/Client');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const PORTAL_CASE_FIELDS = 'title caseNumber court status nextHearingDate filingDate caseOutcome';

const dashboard = asyncHandler(async (req, res) => {
  const clientId = req.user.linkedClient;
  const client = await Client.findById(clientId).select('name email phone');
  if (!client) throw new ApiError(404, 'Client record not found');

  const cases = await Case.find({ client: clientId }).select(PORTAL_CASE_FIELDS).sort({ updatedAt: -1 });
  const caseIds = cases.map((c) => c._id);
  const hearings = await Hearing.find({ case: { $in: caseIds }, date: { $gte: new Date() } })
    .select('date time court bench status case')
    .sort({ date: 1, time: 1 })
    .limit(8);
  const documents = await DocumentFile.find({ client: clientId, sharedWithClient: true })
    .select('fileName fileType fileUrl fileSize uploadedAt')
    .sort({ uploadedAt: -1 });

  res.json({
    success: true,
    data: {
      client: { name: client.name, email: client.email, phone: client.phone },
      cases,
      upcomingHearings: hearings,
      documents,
    },
  });
});

const cases = asyncHandler(async (req, res) => {
  const items = await Case.find({ client: req.user.linkedClient })
    .select(PORTAL_CASE_FIELDS)
    .sort({ updatedAt: -1 });
  res.json({ success: true, data: items });
});

const caseById = asyncHandler(async (req, res) => {
  const item = await Case.findOne({ _id: req.params.id, client: req.user.linkedClient }).select(
    PORTAL_CASE_FIELDS
  );
  if (!item) throw new ApiError(404, 'Case not found');
  const hearings = await Hearing.find({ case: item._id })
    .select('date time court bench status outcome notes')
    .sort({ date: 1 });
  res.json({ success: true, data: { ...item.toObject(), hearings } });
});

const documents = asyncHandler(async (req, res) => {
  const files = await DocumentFile.find({ client: req.user.linkedClient, sharedWithClient: true })
    .select('fileName fileType fileUrl fileSize uploadedAt')
    .sort({ uploadedAt: -1 });
  res.json({ success: true, data: files });
});

module.exports = { dashboard, cases, caseById, documents };
