const Hearing = require('../models/Hearing');
const ITRFiling = require('../models/ITRFiling');
const GSTFiling = require('../models/GSTFiling');
const asyncHandler = require('../utils/asyncHandler');

function monthBounds(year, month) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  return { start, end };
}

function isoDay(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

const getEvents = asyncHandler(async (req, res) => {
  const now = new Date();
  let start;
  let end;
  const hasMonth = req.query.month != null && req.query.month !== '';
  const hasYear = req.query.year != null && req.query.year !== '';

  if (hasMonth && hasYear) {
    const bounds = monthBounds(Number(req.query.year), Number(req.query.month));
    start = bounds.start;
    end = bounds.end;
  } else {
    start = monthBounds(now.getFullYear(), now.getMonth() + 1).start;
    end = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 4, 1));
  }

  const hearingPopulate = {
    path: 'case',
    select: 'title caseNumber court client',
    populate: { path: 'client', select: 'name' },
  };

  const [hearings, itrFilings, gstFilings] = await Promise.all([
    Hearing.find({ date: { $gte: start, $lt: end } })
      .populate(hearingPopulate)
      .sort({ date: 1, time: 1 }),
    ITRFiling.find({ dueDate: { $gte: start, $lt: end } })
      .populate({ path: 'client', select: 'name' })
      .sort({ dueDate: 1 }),
    GSTFiling.find({ dueDate: { $gte: start, $lt: end } })
      .populate({ path: 'client', select: 'name' })
      .sort({ dueDate: 1 }),
  ]);

  const events = [
    ...hearings.map((h) => ({
      id: h._id,
      type: 'hearing',
      date: h.date,
      day: isoDay(h.date),
      time: h.time,
      title: h.case ? `${h.case.client?.name || 'Client'} — ${h.case.title}` : 'Hearing',
      subtitle: [h.case?.caseNumber, h.court, h.bench].filter(Boolean).join(' · '),
      status: h.status || 'Ready',
      caseNumber: h.case?.caseNumber || '',
      court: h.court,
      bench: h.bench,
    })),
    ...itrFilings.map((f) => ({
      id: f._id,
      type: 'itr',
      date: f.dueDate,
      day: isoDay(f.dueDate),
      title: `${f.client?.name || 'Client'} — ${f.itrType}`,
      subtitle: `ITR · AY ${f.assessmentYear}`,
      status: f.stage,
      assessmentYear: f.assessmentYear,
      itrType: f.itrType,
    })),
    ...gstFilings.map((f) => ({
      id: f._id,
      type: 'gst',
      date: f.dueDate,
      day: isoDay(f.dueDate),
      title: `${f.client?.name || 'Client'} — ${f.returnType}`,
      subtitle: `GST · ${f.period} · ${f.gstin}`,
      status: f.stage,
      period: f.period,
      returnType: f.returnType,
      gstin: f.gstin,
    })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date) || String(a.time || '').localeCompare(String(b.time || '')));

  res.json({ success: true, data: events });
});

module.exports = { getEvents };
