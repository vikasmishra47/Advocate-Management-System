const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    case: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true },
    label: { type: String, required: [true, 'Label is required'], trim: true },
    completed: { type: Boolean, default: false },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    dueDate: { type: Date },
  },
  { timestamps: true }
);

taskSchema.index({ case: 1, completed: 1 });
taskSchema.index({ assignedTo: 1, completed: 1 });

module.exports = mongoose.model('Task', taskSchema);
