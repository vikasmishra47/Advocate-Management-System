const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const ESignRequest = require('../models/ESignRequest');
const DocumentFile = require('../models/DocumentFile');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { logFromRequest } = require('../services/activityLogService');
const { primaryClientUrl } = require('../config/env');
const { ensureUploadDir, publicUrl } = require('../services/documentUploadService');
const { addDays } = require('../utils/dates');

const populate = [
  { path: 'document', select: 'fileName fileUrl fileType client sharedWithClient' },
  { path: 'createdBy', select: 'name' },
];

const DISCLAIMER =
  'This is a lightweight signature capture, not a certified digital signature under the Information Technology Act, 2000. Use a licensed provider (e.g. Leegality) where statutory e-sign is required.';

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.document) filter.document = req.query.document;
  const items = await ESignRequest.find(filter).populate(populate).sort({ createdAt: -1 });
  res.json({ success: true, data: items });
});

const create = asyncHandler(async (req, res) => {
  const doc = await DocumentFile.findById(req.body.document);
  if (!doc) throw new ApiError(404, 'Document not found');
  const token = crypto.randomBytes(24).toString('hex');
  const item = await ESignRequest.create({
    document: doc._id,
    token,
    recipientEmail: req.body.recipientEmail,
    recipientName: req.body.recipientName,
    status: 'Sent',
    expiresAt: addDays(new Date(), 14),
    createdBy: req.user._id,
  });
  const populated = await ESignRequest.findById(item._id).populate(populate);
  const clientUrl = primaryClientUrl();
  await logFromRequest(req, {
    action: `requested e-sign from ${req.body.recipientName}`,
    targetType: 'esign',
    targetLabel: doc.fileName,
  });
  res.status(201).json({
    success: true,
    data: {
      ...populated.toObject(),
      signUrl: `${clientUrl}/sign/${token}`,
      disclaimer: DISCLAIMER,
    },
  });
});

function publicPayload(item) {
  return {
    id: item._id,
    status: item.status,
    recipientName: item.recipientName,
    expiresAt: item.expiresAt,
    document: {
      fileName: item.document?.fileName,
      fileUrl: item.document?.fileUrl,
      fileType: item.document?.fileType,
    },
    signedAt: item.signedAt,
    disclaimer: DISCLAIMER,
  };
}

const getPublic = asyncHandler(async (req, res) => {
  const item = await ESignRequest.findOne({ token: req.params.token }).populate(populate);
  if (!item) throw new ApiError(404, 'Signature request not found');
  if (item.expiresAt && item.expiresAt < new Date() && item.status !== 'Signed') {
    item.status = 'Expired';
    await item.save();
  }
  if (item.status === 'Sent') {
    item.status = 'Viewed';
    await item.save();
  }
  res.json({ success: true, data: publicPayload(item) });
});

const signPublic = asyncHandler(async (req, res) => {
  const item = await ESignRequest.findOne({ token: req.params.token }).populate(populate);
  if (!item) throw new ApiError(404, 'Signature request not found');
  if (item.status === 'Signed') throw new ApiError(422, 'This document is already signed');
  if (item.expiresAt && item.expiresAt < new Date()) throw new ApiError(410, 'This signature link has expired');
  const dataUrl = req.body.signature;
  if (!dataUrl || !String(dataUrl).startsWith('data:image')) {
    throw new ApiError(422, 'A signature image is required');
  }

  const match = String(dataUrl).match(/^data:image\/(\w+);base64,(.+)$/);
  if (!match) throw new ApiError(422, 'Invalid signature image');
  const buf = Buffer.from(match[2], 'base64');
  const dir = ensureUploadDir();
  const filename = `sign-${item._id}-${Date.now()}.png`;
  fs.writeFileSync(path.join(dir, filename), buf);
  const url = publicUrl(filename);

  item.status = 'Signed';
  item.signedAt = new Date();
  item.signatureImageUrl = url;
  item.signerIp = req.ip || req.headers['x-forwarded-for'] || '';
  await item.save();

  const doc = await DocumentFile.findById(item.document._id || item.document);
  if (doc) {
    doc.signatures.push({
      signerName: req.body.signerName || item.recipientName,
      signedAt: item.signedAt,
      ip: item.signerIp,
      signatureImageUrl: url,
    });
    await doc.save();
  }

  res.json({ success: true, data: publicPayload(item) });
});

module.exports = { getAll, create, getPublic, signPublic, DISCLAIMER };
