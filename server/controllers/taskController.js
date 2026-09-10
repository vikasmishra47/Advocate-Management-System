const Task = require('../models/Task');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { noonUtc } = require('../utils/dates');

const populate = [
  { path: 'case', select: 'title caseNumber' },
  { path: 'assignedTo', select: 'name email' },
];

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.case) filter.case = req.query.case;
  if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;
  if (req.query.completed === 'true') filter.completed = true;
  if (req.query.completed === 'false') filter.completed = false;
  const items = await Task.find(filter).populate(populate).sort({ dueDate: 1, createdAt: 1 });
  res.json({ success: true, data: items });
});

const create = asyncHandler(async (req, res) => {
  const linked = await Case.findById(req.body.case);
  if (!linked) throw new ApiError(404, 'Case not found');
  const item = await Task.create({
    case: req.body.case,
    label: req.body.label,
    assignedTo: req.body.assignedTo || undefined,
    dueDate: req.body.dueDate ? noonUtc(req.body.dueDate) : undefined,
    completed: Boolean(req.body.completed),
  });
  const populated = await Task.findById(item._id).populate(populate);
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const item = await Task.findByIdAndUpdate(
    req.params.id,
    {
      label: req.body.label,
      assignedTo: req.body.assignedTo,
      dueDate: req.body.dueDate ? noonUtc(req.body.dueDate) : req.body.dueDate === null ? null : undefined,
      completed: req.body.completed,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!item) throw new ApiError(404, 'Task not found');
  res.json({ success: true, data: item });
});

const toggle = asyncHandler(async (req, res) => {
  const item = await Task.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Task not found');
  item.completed = typeof req.body.completed === 'boolean' ? req.body.completed : !item.completed;
  await item.save();
  const populated = await Task.findById(item._id).populate(populate);
  res.json({ success: true, data: populated });
});

const remove = asyncHandler(async (req, res) => {
  const item = await Task.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Task not found');
  res.json({ success: true, data: { id: item._id } });
});

module.exports = { getAll, create, update, toggle, remove };
