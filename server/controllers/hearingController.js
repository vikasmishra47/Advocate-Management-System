const Hearing = require('../models/Hearing');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

function noonUtc(value) {
  const day = String(value).slice(0, 10);
  return new Date(`${day}T12:00:00.000Z`);
}

const populate = {
  path: 'case',
  select: 'title caseNumber court client nextHearingDate',
  populate: { path: 'client', select: 'name' },
};

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.case) filter.case = req.query.case;
  const hearings = await Hearing.find(filter).populate(populate).sort({ date: 1, time: 1 });
  res.json({ success: true, data: hearings });
});

const getById = asyncHandler(async (req, res) => {
  const hearing = await Hearing.findById(req.params.id).populate(populate);
  if (!hearing) throw new ApiError(404, 'Hearing not found');
  res.json({ success: true, data: hearing });
});

async function syncCaseNextHearing(caseId) {
  const upcoming = await Hearing.find({ case: caseId, date: { $gte: new Date(new Date().toDateString()) } }).sort({
    date: 1,
    time: 1,
  });
  const next = upcoming[0];
  await Case.findByIdAndUpdate(caseId, {
    nextHearingDate: next ? next.date : undefined,
    ...(next?.court ? { court: next.court } : {}),
  });
}

const create = asyncHandler(async (req, res) => {
  const linked = await Case.findById(req.body.case);
  if (!linked) throw new ApiError(404, 'Case not found');

  const hearing = await Hearing.create({
    case: req.body.case,
    date: noonUtc(req.body.date),
    time: req.body.time,
    court: req.body.court,
    bench: req.body.bench || '',
    status: req.body.status || 'Ready',
    notes: req.body.notes || '',
    itemNumber: req.body.itemNumber || undefined,
    outcome: req.body.outcome || '',
  });

  await syncCaseNextHearing(linked._id);
  const populated = await Hearing.findById(hearing._id).populate(populate);
  res.status(201).json({ success: true, data: populated });
});

const update = asyncHandler(async (req, res) => {
  const hearing = await Hearing.findByIdAndUpdate(
    req.params.id,
    {
      case: req.body.case,
      date: req.body.date ? noonUtc(req.body.date) : undefined,
      time: req.body.time,
      court: req.body.court,
      bench: req.body.bench,
      status: req.body.status,
      notes: req.body.notes,
      itemNumber: req.body.itemNumber,
      outcome: req.body.outcome,
    },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!hearing) throw new ApiError(404, 'Hearing not found');
  await syncCaseNextHearing(hearing.case._id || hearing.case);
  res.json({ success: true, data: hearing });
});

const remove = asyncHandler(async (req, res) => {
  const hearing = await Hearing.findByIdAndDelete(req.params.id);
  if (!hearing) throw new ApiError(404, 'Hearing not found');
  await syncCaseNextHearing(hearing.case);
  res.json({ success: true, data: { id: hearing._id } });
});

module.exports = { getAll, getById, create, update, remove };
