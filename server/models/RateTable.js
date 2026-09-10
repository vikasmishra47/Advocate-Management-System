const mongoose = require('mongoose');
const { RATE_TABLE_KEYS } = require('../utils/constants');

const rateTableSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, enum: RATE_TABLE_KEYS },
    rates: { type: mongoose.Schema.Types.Mixed, default: {} },
    lastUpdated: { type: Date, default: null },
    sourceNote: { type: String, default: '', trim: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RateTable', rateTableSchema);
