const TaskTemplate = require('../models/TaskTemplate');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.caseType) filter.caseType = req.query.caseType;
  const items = await TaskTemplate.find(filter).sort({ name: 1 });
  res.json({ success: true, data: items });
});

const create = asyncHandler(async (req, res) => {
  const item = await TaskTemplate.create({
    name: req.body.name,
    caseType: req.body.caseType || 'Civil',
    items: req.body.items || [],
  });
  res.status(201).json({ success: true, data: item });
});

const update = asyncHandler(async (req, res) => {
  const item = await TaskTemplate.findByIdAndUpdate(
    req.params.id,
    {
      name: req.body.name,
      caseType: req.body.caseType,
      items: req.body.items,
    },
    { new: true, runValidators: true }
  );
  if (!item) throw new ApiError(404, 'Task template not found');
  res.json({ success: true, data: item });
});

const remove = asyncHandler(async (req, res) => {
  const item = await TaskTemplate.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Task template not found');
  res.json({ success: true, data: { id: item._id } });
});

module.exports = { getAll, create, update, remove };
