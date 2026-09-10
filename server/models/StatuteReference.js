const mongoose = require('mongoose');

const statuteReferenceSchema = new mongoose.Schema(
  {
    actName: { type: String, required: true, trim: true },
    sectionNumber: { type: String, required: true, trim: true },
    sectionTitle: { type: String, default: '', trim: true },
    sectionText: { type: String, default: '', trim: true },
    relatedCaseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Case' }],
  },
  { timestamps: true }
);

statuteReferenceSchema.index({ actName: 1, sectionNumber: 1 }, { unique: true });
statuteReferenceSchema.index({ actName: 1 });

module.exports = mongoose.model('StatuteReference', statuteReferenceSchema);
