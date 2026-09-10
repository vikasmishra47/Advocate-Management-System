const mongoose = require('mongoose');
const { DELEGATION_STATUSES } = require('../utils/constants');

const delegationSchema = new mongoose.Schema(
  {
    fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    toUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
    description: { type: String, required: [true, 'Description is required'], trim: true },
    status: { type: String, enum: DELEGATION_STATUSES, default: 'Intimated' },
  },
  { timestamps: true }
);

delegationSchema.index({ toUser: 1, status: 1 });
delegationSchema.index({ fromUser: 1 });

module.exports = mongoose.model('Delegation', delegationSchema);
