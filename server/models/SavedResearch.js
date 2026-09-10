const mongoose = require('mongoose');

const researchItemSchema = new mongoose.Schema(
  {
    citation: { type: String, default: '', trim: true },
    title: { type: String, required: true, trim: true },
    court: { type: String, default: '', trim: true },
    date: { type: String, default: '', trim: true },
    sourceUrl: { type: String, default: '', trim: true },
    directPdfUrl: { type: String, default: '', trim: true },
    inAppViewable: { type: Boolean, default: false },
    notes: { type: String, default: '', trim: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const savedResearchSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: [true, 'Title is required'], trim: true },
    linkedCase: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', default: null },
    items: { type: [researchItemSchema], default: [] },
  },
  { timestamps: true }
);

savedResearchSchema.index({ user: 1, updatedAt: -1 });
savedResearchSchema.index({ linkedCase: 1 });

module.exports = mongoose.model('SavedResearch', savedResearchSchema);
