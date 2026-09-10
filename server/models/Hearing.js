const mongoose = require('mongoose');
const { COURTS, HEARING_STATUSES } = require('../utils/constants');

const hearingSchema = new mongoose.Schema(
  {
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true },
    date: { type: Date, required: [true, 'Date is required'] },
    time: { type: String, required: [true, 'Time is required'], trim: true },
    court: { type: String, enum: COURTS, required: [true, 'Court is required'] },
    bench: { type: String, default: '', trim: true },
    status: { type: String, enum: HEARING_STATUSES, default: 'Ready' },
    notes: { type: String, default: '', trim: true },
    itemNumber: { type: Number },
    outcome: { type: String, default: '', trim: true },
    reminder2DaySent: { type: Boolean, default: false },
    reminderMorningSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

hearingSchema.index({ date: 1 });
hearingSchema.index({ case: 1 });

module.exports = mongoose.model('Hearing', hearingSchema);
