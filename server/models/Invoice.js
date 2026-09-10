const mongoose = require('mongoose');
const { INVOICE_STATUSES } = require('../utils/constants');

const lineItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1 },
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
    sourceType: { type: String, enum: ['time', 'expense', 'manual'], default: 'manual' },
    sourceId: { type: mongoose.Schema.Types.ObjectId },
  },
  { _id: true }
);

const invoiceSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    lineItems: { type: [lineItemSchema], default: [] },
    gstRate: { type: Number, default: 18 },
    subtotal: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    status: { type: String, enum: INVOICE_STATUSES, default: 'Draft' },
    dueDate: { type: Date },
    paidDate: { type: Date },
    paymentLink: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    clientGstin: { type: String, default: '', trim: true, uppercase: true },
    clientLegalName: { type: String, default: '', trim: true },
    gstinStatus: { type: String, default: '', trim: true },
    gstinWarning: { type: String, default: '', trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

invoiceSchema.index({ client: 1, createdAt: -1 });
invoiceSchema.index({ status: 1, dueDate: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
