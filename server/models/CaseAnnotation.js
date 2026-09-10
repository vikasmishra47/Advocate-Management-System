const mongoose = require('mongoose');

const HIGHLIGHT_COLORS = ['gold', 'amber', 'sage'];

const highlightSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    pageNumber: { type: Number, min: 1, default: 1 },
    color: { type: String, enum: HIGHLIGHT_COLORS, default: 'gold' },
    note: { type: String, default: '', trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const caseAnnotationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    documentUrl: { type: String, required: true, trim: true },
    highlights: { type: [highlightSchema], default: [] },
  },
  { timestamps: true }
);

caseAnnotationSchema.index({ user: 1, documentUrl: 1 }, { unique: true });

module.exports = mongoose.model('CaseAnnotation', caseAnnotationSchema);
module.exports.HIGHLIGHT_COLORS = HIGHLIGHT_COLORS;
