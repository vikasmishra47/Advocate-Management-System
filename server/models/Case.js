const mongoose = require('mongoose');
const { COURTS, CASE_STATUSES, CASE_OUTCOMES, CASE_TYPES } = require('../utils/constants');

const orderSheetEntrySchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    source: { type: String, enum: ['hearing', 'ecourts', 'manual'], default: 'manual' },
    summary: { type: String, default: '', trim: true },
    nextDate: { type: Date },
    status: { type: String, default: '', trim: true },
    hearing: { type: mongoose.Schema.Types.ObjectId, ref: 'Hearing' },
  },
  { _id: true }
);

const caseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true },
    caseNumber: { type: String, required: [true, 'Case number is required'], trim: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    court: { type: String, enum: COURTS, required: [true, 'Court is required'] },
    status: { type: String, enum: CASE_STATUSES, default: 'Pending' },
    filingDate: { type: Date, required: [true, 'Filing date is required'] },
    nextHearingDate: { type: Date },
    notes: { type: String, default: '', trim: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cnrNumber: { type: String, default: '', trim: true },
    lastSyncedAt: { type: Date, default: null },
    lastSyncedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    opposingParty: { type: String, default: '', trim: true },
    caseType: { type: String, enum: CASE_TYPES, default: 'Civil' },
    caseOutcome: { type: String, enum: CASE_OUTCOMES, default: 'Ongoing' },
    limitationDate: { type: Date },
    limitationDescription: { type: String, default: '', trim: true },
    orderSheet: { type: [orderSheetEntrySchema], default: [] },
  },
  { timestamps: true }
);

caseSchema.index({ caseNumber: 1 });
caseSchema.index({ client: 1, court: 1, status: 1 });
caseSchema.index({ limitationDate: 1 });
caseSchema.index({ cnrNumber: 1 });
caseSchema.index({ lastSyncedAt: 1 });

module.exports = mongoose.model('Case', caseSchema);
