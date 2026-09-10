const mongoose = require('mongoose');
const { EXPENSE_CATEGORIES } = require('../utils/constants');

const expenseSchema = new mongoose.Schema(
  {
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true },
    description: { type: String, required: [true, 'Description is required'], trim: true },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: 'Other' },
    amount: { type: Number, required: [true, 'Amount is required'] },
    date: { type: Date, required: [true, 'Date is required'] },
    billable: { type: Boolean, default: true },
    invoiced: { type: Boolean, default: false },
    receiptUrl: { type: String, default: '', trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

expenseSchema.index({ case: 1, date: -1 });
expenseSchema.index({ invoiced: 1, billable: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
