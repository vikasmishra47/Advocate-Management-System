const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    phone: { type: String, required: [true, 'Phone is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], lowercase: true, trim: true },
    address: { type: String, default: '', trim: true },
    gstin: { type: String, default: '', trim: true, uppercase: true },
    cin: { type: String, default: '', trim: true, uppercase: true },
    udyamNumber: { type: String, default: '', trim: true, uppercase: true },
    ifsc: { type: String, default: '', trim: true, uppercase: true },
    bankName: { type: String, default: '', trim: true },
    bankBranch: { type: String, default: '', trim: true },
    bankAddress: { type: String, default: '', trim: true },
    bankCity: { type: String, default: '', trim: true },
    bankState: { type: String, default: '', trim: true },
    linkedCases: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Case' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

clientSchema.index({ name: 'text', email: 'text' });

module.exports = mongoose.model('Client', clientSchema);
