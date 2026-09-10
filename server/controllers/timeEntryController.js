const TimeEntry = require('../models/TimeEntry');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { logFromRequest } = require('../services/activityLogService');

const populate = [
  { path: 'case', select: 'title caseNumber client', populate: { path: 'client', select: 'name' } },
  { path: 'user', select: 'name email' },
];

function durationBetween(start, end) {
  if (!start || !end) return 0;
  return Math.max(0, Math.round((new Date(end) - new Date(start)) / 60000));
}

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.case) filter.case = req.query.case;
  if (req.query.user) filter.user = req.query.user;
  if (req.query.invoiced === 'true') filter.invoiced = true;
  if (req.query.invoiced === 'false') filter.invoiced = false;
  if (req.query.running === 'true') filter.endTime = null;
  if (req.query.from || req.query.to) {
    filter.startTime = {};
    if (req.query.from) filter.startTime.$gte = new Date(req.query.from);
    if (req.query.to) filter.startTime.$lte = new Date(req.query.to);
  }
  const items = await TimeEntry.find(filter).populate(populate).sort({ startTime: -1 });
  res.json({ success: true, data: items });
});

const getRunning = asyncHandler(async (req, res) => {
  const item = await TimeEntry.findOne({ user: req.user._id, endTime: null }).populate(populate);
  res.json({ success: true, data: item });
});

const create = asyncHandler(async (req, res) => {
  const linked = await Case.findById(req.body.case);
  if (!linked) throw new ApiError(404, 'Case not found');

  const startTime = new Date(req.body.startTime);
  const endTime = req.body.endTime ? new Date(req.body.endTime) : null;
  const durationMinutes =
    req.body.durationMinutes != null && req.body.durationMinutes !== ''
      ? Number(req.body.durationMinutes)
      : durationBetween(startTime, endTime);

  const item = await TimeEntry.create({
    case: req.body.case,
    user: req.body.user || req.user._id,
    description: req.body.description || '',
    startTime,
    endTime,
    durationMinutes,
    billable: req.body.billable !== false,
    hourlyRate: req.body.hourlyRate != null && req.body.hourlyRate !== '' ? req.body.hourlyRate : null,
  });

  const populated = await TimeEntry.findById(item._id).populate(populate);
  await logFromRequest(req, {
    action: `logged time on '${linked.caseNumber}'`,
    targetType: 'time',
    targetLabel: linked.caseNumber,
  });
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const existing = await TimeEntry.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Time entry not found');

  const startTime = req.body.startTime ? new Date(req.body.startTime) : existing.startTime;
  const endTime = req.body.endTime ? new Date(req.body.endTime) : req.body.endTime === null ? null : existing.endTime;
  let durationMinutes = req.body.durationMinutes;
  if (durationMinutes == null || durationMinutes === '') {
    durationMinutes = endTime ? durationBetween(startTime, endTime) : existing.durationMinutes;
  }

  const item = await TimeEntry.findByIdAndUpdate(
    req.params.id,
    {
      description: req.body.description,
      startTime,
      endTime,
      durationMinutes,
      billable: req.body.billable,
      hourlyRate: req.body.hourlyRate,
      invoiced: req.body.invoiced,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  res.json({ success: true, data: item });
});

const stop = asyncHandler(async (req, res) => {
  const item = await TimeEntry.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Time entry not found');
  if (item.endTime) throw new ApiError(422, 'Timer is already stopped');
  item.endTime = new Date();
  item.durationMinutes = durationBetween(item.startTime, item.endTime);
  if (req.body.description) item.description = req.body.description;
  await item.save();
  const populated = await TimeEntry.findById(item._id).populate(populate);
  res.json({ success: true, data: populated });
});

const remove = asyncHandler(async (req, res) => {
  const item = await TimeEntry.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Time entry not found');
  res.json({ success: true, data: { id: item._id } });
});

module.exports = { getAll, getRunning, create, update, stop, remove };
