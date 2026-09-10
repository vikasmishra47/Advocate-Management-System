const mongoose = require('mongoose');

const TARGET_TYPES = [
  'case',
  'client',
  'draft',
  'document',
  'registry',
  'itr',
  'gst',
  'delegation',
  'time',
  'expense',
  'invoice',
  'task',
  'limitation',
  'esign',
  'notification',
];

const activityLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String, default: '', trim: true },
    action: { type: String, required: [true, 'Action is required'], trim: true },
    targetType: { type: String, enum: TARGET_TYPES, required: true },
    targetLabel: { type: String, required: [true, 'Target label is required'], trim: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

activityLogSchema.index({ timestamp: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
