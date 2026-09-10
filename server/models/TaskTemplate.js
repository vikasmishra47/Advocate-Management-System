const mongoose = require('mongoose');
const { CASE_TYPES } = require('../utils/constants');

const taskTemplateItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    defaultAssignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: true }
);

const taskTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    caseType: { type: String, enum: CASE_TYPES, default: 'Civil' },
    items: { type: [taskTemplateItemSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TaskTemplate', taskTemplateSchema);
