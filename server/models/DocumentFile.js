const mongoose = require('mongoose');

const documentFileSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    fileName: { type: String, required: [true, 'File name is required'], trim: true },
    fileType: { type: String, default: 'file' },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
    sharedWithClient: { type: Boolean, default: false },
    signatures: [
      {
        signerName: { type: String, trim: true },
        signedAt: { type: Date },
        ip: { type: String, default: '' },
        signatureImageUrl: { type: String, default: '' },
      },
    ],
  },
  { timestamps: true }
);

documentFileSchema.index({ client: 1 });

module.exports = mongoose.model('DocumentFile', documentFileSchema);
