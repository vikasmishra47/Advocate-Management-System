const mongoose = require('mongoose');
const { ITR_TYPES, ITR_STAGES, defaultItrChecklist } = require('../utils/constants');

const checklistItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true },
    checked: { type: Boolean, default: false },
  },
  { _id: false }
);

const itrFilingSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    assessmentYear: { type: String, required: [true, 'Assessment year is required'], trim: true },
    itrType: { type: String, enum: ITR_TYPES, required: true },
    stage: { type: String, enum: ITR_STAGES, default: 'Docs pending' },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    filedDate: { type: Date, default: null },
    refundAmount: { type: Number, default: null },
    notes: { type: String, default: '', trim: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    checklist: { type: [checklistItemSchema], default: defaultItrChecklist },
  },
  { timestamps: true }
);

itrFilingSchema.index({ client: 1, assessmentYear: 1 });
itrFilingSchema.index({ dueDate: 1, stage: 1 });

module.exports = mongoose.model('ITRFiling', itrFilingSchema);
