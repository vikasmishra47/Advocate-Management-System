const Hearing = require('../models/Hearing');
const asyncHandler = require('../utils/asyncHandler');
const { addDays } = require('../utils/dates');
const { COURTS, getCauseListSource } = require('../utils/constants');
const { attachSources } = require('../services/causeListAdapters');

function localIso(value) {
  const d = new Date(value);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const getCauseList = asyncHandler(async (req, res) => {
  const day = String(req.query.date || localIso(new Date())).slice(0, 10);
  const pivot = new Date(`${day}T12:00:00`);
  const hearings = await Hearing.find({
    date: { $gte: addDays(pivot, -1), $lte: addDays(pivot, 1) },
  })
    .populate({
      path: 'case',
      select: 'title caseNumber court client nextHearingDate',
      populate: { path: 'client', select: 'name' },
    })
    .sort({ court: 1, itemNumber: 1, time: 1 });

  const forDay = hearings.filter((h) => localIso(h.date) === day);
  const rawGroups = [];
  const index = new Map();
  forDay.forEach((h) => {
    const court = h.court || 'Unlisted';
    if (!index.has(court)) {
      const group = { court, items: [] };
      index.set(court, group);
      rawGroups.push(group);
    }
    index.get(court).items.push(h);
  });

  const groups = attachSources(rawGroups);
  const sources = COURTS.map((court) => getCauseListSource(court));

  res.json({ success: true, data: { date: day, groups, hearings: forDay, sources } });
});

module.exports = { getCauseList };
