const mongoose = require('mongoose');
const { GST_PERIOD_TYPES, GST_RETURN_TYPES, GST_STAGES, defaultGstChecklist } = require('../utils/constants');

const checklistItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true },
    checked: { type: Boolean, default: false },
  },
  { _id: false }
);

const gstFilingSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    gstin: { type: String, required: [true, 'GSTIN is required'], trim: true, uppercase: true },
    periodType: { type: String, enum: GST_PERIOD_TYPES, required: true },
    period: { type: String, required: [true, 'Period is required'], trim: true },
    returnType: { type: String, enum: GST_RETURN_TYPES, required: true },
    stage: { type: String, enum: GST_STAGES, default: 'Data pending' },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    filedDate: { type: Date, default: null },
    taxPayable: { type: Number, default: null },
    notes: { type: String, default: '', trim: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    checklist: { type: [checklistItemSchema], default: defaultGstChecklist },
  },
  { timestamps: true }
);

gstFilingSchema.index({ client: 1, period: 1, returnType: 1 });
gstFilingSchema.index({ dueDate: 1, stage: 1 });

module.exports = mongoose.model('GSTFiling', gstFilingSchema);
