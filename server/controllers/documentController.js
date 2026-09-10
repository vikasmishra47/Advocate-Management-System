const DocumentFile = require('../models/DocumentFile');
const Client = require('../models/Client');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const {
  fileTypeFromName,
  publicUrl,
  removeFile,
  storedNameFromUrl,
} = require('../services/documentUploadService');
const { logFromRequest } = require('../services/activityLogService');

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.client) filter.client = req.query.client;
  const files = await DocumentFile.find(filter).sort({ uploadedAt: -1 });

  if (req.query.grouped === 'true') {
    const clients = await Client.find().select('name');
    const byClient = clients.map((c) => ({
      client: c,
      files: files.filter((f) => String(f.client) === String(c._id)),
      count: files.filter((f) => String(f.client) === String(c._id)).length,
    }));
    return res.json({ success: true, data: byClient });
  }

  res.json({ success: true, data: files });
});

const getById = asyncHandler(async (req, res) => {
  const file = await DocumentFile.findById(req.params.id);
  if (!file) throw new ApiError(404, 'Document not found');
  res.json({ success: true, data: file });
});

const create = asyncHandler(async (req, res) => {
  const clientId = req.body.client || req.body.clientId;
  const client = await Client.findById(clientId);
  if (!client) throw new ApiError(404, 'Client not found');
  if (!req.file) throw new ApiError(422, 'A file is required');

  const doc = await DocumentFile.create({
    client: client._id,
    fileName: req.file.originalname,
    fileType: fileTypeFromName(req.file.originalname),
    fileUrl: publicUrl(req.file.filename),
    fileSize: req.file.size || 0,
    uploadedBy: req.user._id,
    case: req.body.case || undefined,
    sharedWithClient: req.body.sharedWithClient === true || req.body.sharedWithClient === 'true',
  });

  await logFromRequest(req, {
    action: `uploaded document '${doc.fileName}'`,
    targetType: 'document',
    targetLabel: doc.fileName,
  });
  res.status(201).json({ success: true, data: doc });
});

const update = asyncHandler(async (req, res) => {
  const file = await DocumentFile.findByIdAndUpdate(
    req.params.id,
    {
      fileName: req.body.fileName,
      sharedWithClient: req.body.sharedWithClient,
      case: req.body.case,
    },
    { new: true, runValidators: true }
  );
  if (!file) throw new ApiError(404, 'Document not found');
  res.json({ success: true, data: file });
});

const remove = asyncHandler(async (req, res) => {
  const file = await DocumentFile.findByIdAndDelete(req.params.id);
  if (!file) throw new ApiError(404, 'Document not found');
  removeFile(storedNameFromUrl(file.fileUrl));
  res.json({ success: true, data: { id: file._id } });
});

module.exports = { getAll, getById, create, update, remove };
