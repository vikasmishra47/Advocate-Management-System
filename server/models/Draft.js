const mongoose = require('mongoose');
const { DRAFT_TYPES, DRAFT_STATUSES, TEMPLATE_NAMES } = require('../utils/constants');

const draftSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true },
    type: { type: String, enum: DRAFT_TYPES, required: true },
    templateName: { type: String, enum: TEMPLATE_NAMES },
    linkedCase: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
    content: { type: String, default: '' },
    status: { type: String, enum: DRAFT_STATUSES, default: 'Draft' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

draftSchema.index({ createdBy: 1, status: 1 });

module.exports = mongoose.model('Draft', draftSchema);
