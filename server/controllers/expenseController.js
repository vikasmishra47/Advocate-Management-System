const Expense = require('../models/Expense');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { noonUtc } = require('../utils/dates');
const { publicUrl } = require('../services/documentUploadService');
const { logFromRequest } = require('../services/activityLogService');

const populate = [
  { path: 'case', select: 'title caseNumber client', populate: { path: 'client', select: 'name' } },
  { path: 'createdBy', select: 'name' },
];

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.case) filter.case = req.query.case;
  if (req.query.invoiced === 'true') filter.invoiced = true;
  if (req.query.invoiced === 'false') filter.invoiced = false;
  const items = await Expense.find(filter).populate(populate).sort({ date: -1 });
  res.json({ success: true, data: items });
});

const create = asyncHandler(async (req, res) => {
  const linked = await Case.findById(req.body.case);
  if (!linked) throw new ApiError(404, 'Case not found');

  const receiptUrl = req.file ? publicUrl(req.file.filename) : req.body.receiptUrl || '';

  const item = await Expense.create({
    case: req.body.case,
    description: req.body.description,
    category: req.body.category || 'Other',
    amount: req.body.amount,
    date: noonUtc(req.body.date),
    billable: req.body.billable !== false && req.body.billable !== 'false',
    receiptUrl,
    createdBy: req.user._id,
  });

  const populated = await Expense.findById(item._id).populate(populate);
  await logFromRequest(req, {
    action: `logged expense on '${linked.caseNumber}'`,
    targetType: 'expense',
    targetLabel: linked.caseNumber,
  });
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const receiptUrl = req.file ? publicUrl(req.file.filename) : req.body.receiptUrl;
  const item = await Expense.findByIdAndUpdate(
    req.params.id,
    {
      description: req.body.description,
      category: req.body.category,
      amount: req.body.amount,
      date: req.body.date ? noonUtc(req.body.date) : undefined,
      billable: req.body.billable,
      invoiced: req.body.invoiced,
      receiptUrl,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!item) throw new ApiError(404, 'Expense not found');
  res.json({ success: true, data: item });
});

const remove = asyncHandler(async (req, res) => {
  const item = await Expense.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Expense not found');
  res.json({ success: true, data: { id: item._id } });
});

module.exports = { getAll, create, update, remove };
