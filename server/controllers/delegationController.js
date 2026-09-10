const Delegation = require('../models/Delegation');
const User = require('../models/User');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const populate = [
  { path: 'fromUser', select: 'name email role' },
  { path: 'toUser', select: 'name email role' },
  { path: 'case', select: 'title caseNumber court' },
];

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.toUser) filter.toUser = req.query.toUser;
  if (req.query.fromUser) filter.fromUser = req.query.fromUser;
  if (req.query.status) filter.status = req.query.status;
  const delegations = await Delegation.find(filter).populate(populate).sort({ createdAt: -1 });
  res.json({ success: true, data: delegations });
});

const getById = asyncHandler(async (req, res) => {
  const item = await Delegation.findById(req.params.id).populate(populate);
  if (!item) throw new ApiError(404, 'Delegation not found');
  res.json({ success: true, data: item });
});

const create = asyncHandler(async (req, res) => {
  const toUser = await User.findById(req.body.toUser);
  if (!toUser) throw new ApiError(404, 'Assignee not found');
  if (req.body.case) {
    const linked = await Case.findById(req.body.case);
    if (!linked) throw new ApiError(404, 'Case not found');
  }

  const item = await Delegation.create({
    fromUser: req.body.fromUser || req.user._id,
    toUser: req.body.toUser,
    case: req.body.case || undefined,
    description: req.body.description,
    status: req.body.status || 'Intimated',
  });

  const populated = await Delegation.findById(item._id).populate(populate);
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const item = await Delegation.findByIdAndUpdate(
    req.params.id,
    {
      toUser: req.body.toUser,
      case: req.body.case,
      description: req.body.description,
      status: req.body.status,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!item) throw new ApiError(404, 'Delegation not found');
  res.json({ success: true, data: item });
});

const remove = asyncHandler(async (req, res) => {
  const item = await Delegation.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Delegation not found');
  res.json({ success: true, data: { id: item._id } });
});

module.exports = { getAll, getById, create, update, remove };
