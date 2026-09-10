const mongoose = require('mongoose');

const timeEntrySchema = new mongoose.Schema(
  {
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, default: '', trim: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date },
    durationMinutes: { type: Number, default: 0 },
    billable: { type: Boolean, default: true },
    hourlyRate: { type: Number, default: null },
    invoiced: { type: Boolean, default: false },
  },
  { timestamps: true }
);

timeEntrySchema.index({ case: 1, startTime: -1 });
timeEntrySchema.index({ user: 1, startTime: -1 });
timeEntrySchema.index({ invoiced: 1, billable: 1 });

module.exports = mongoose.model('TimeEntry', timeEntrySchema);
