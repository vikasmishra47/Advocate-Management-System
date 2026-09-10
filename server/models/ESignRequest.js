const mongoose = require('mongoose');
const { ESIGN_STATUSES } = require('../utils/constants');

const esignRequestSchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'DocumentFile', required: true },
    token: { type: String, required: true, unique: true, index: true },
    recipientEmail: { type: String, required: true, lowercase: true, trim: true },
    recipientName: { type: String, required: true, trim: true },
    status: { type: String, enum: ESIGN_STATUSES, default: 'Sent' },
    signedAt: { type: Date },
    signatureImageUrl: { type: String, default: '' },
    signerIp: { type: String, default: '' },
    expiresAt: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ESignRequest', esignRequestSchema);
