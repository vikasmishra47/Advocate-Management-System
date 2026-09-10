const Case = require('../models/Case');
const Draft = require('../models/Draft');
const RegistryItem = require('../models/RegistryItem');
const Hearing = require('../models/Hearing');
const ITRFiling = require('../models/ITRFiling');
const GSTFiling = require('../models/GSTFiling');
const { CASE_STATUSES } = require('../utils/constants');
const asyncHandler = require('../utils/asyncHandler');
const limitationService = require('../services/limitationService');

const SPARK_DAYS = 14;
const TZ = 'Asia/Kolkata';

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek(date) {
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function isoDayLocal(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayKeys(days) {
  const start = addDays(startOfDay(new Date()), -(days - 1));
  const keys = [];
  for (let i = 0; i < days; i += 1) {
    keys.push(isoDayLocal(addDays(start, i)));
  }
  return keys;
}

function weekTrend(thisWeek, lastWeek) {
  if (thisWeek == null || lastWeek == null) return null;
  const delta = thisWeek - lastWeek;
  if (delta === 0) return null;
  return { delta, period: 'week' };
}

async function countInRange(Model, field, start, end, extra = {}) {
  return Model.countDocuments({ ...extra, [field]: { $gte: start, $lt: end } });
}

async function sparkline(Model, dateField, days = SPARK_DAYS, extra = {}) {
  const start = addDays(startOfDay(new Date()), -(days - 1));
  const match = { ...extra, [dateField]: { $gte: start } };
  const rows = await Model.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: `$${dateField}`, timezone: TZ } },
        n: { $sum: 1 },
      },
    },
  ]);
  const map = Object.fromEntries(rows.map((row) => [row._id, row.n]));
  return dayKeys(days).map((key) => map[key] || 0);
}

const getStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const weekStart = startOfWeek(now);
  const weekEnd = addDays(weekStart, 7);
  const lastWeekStart = addDays(weekStart, -7);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [
    totalCases,
    pendingDrafts,
    registryInProgress,
    hearingsThisWeek,
    hearingsLastWeek,
    casesThisWeek,
    casesLastWeek,
    draftsThisWeek,
    draftsLastWeek,
    registryThisWeek,
    registryLastWeek,
    itrDueThisMonth,
    gstReturnsPending,
    caseStatusRows,
    casesSpark,
    hearingsSpark,
    draftsSpark,
    registrySpark,
    itrSpark,
    gstSpark,
    limitationAlerts,
  ] = await Promise.all([
    Case.countDocuments(),
    Draft.countDocuments({ status: 'Draft' }),
    RegistryItem.countDocuments({ stage: { $ne: 'Registered' } }),
    Hearing.countDocuments({ date: { $gte: weekStart, $lt: weekEnd } }),
    Hearing.countDocuments({ date: { $gte: lastWeekStart, $lt: weekStart } }),
    countInRange(Case, 'filingDate', weekStart, weekEnd),
    countInRange(Case, 'filingDate', lastWeekStart, weekStart),
    countInRange(Draft, 'createdAt', weekStart, weekEnd, { status: 'Draft' }),
    countInRange(Draft, 'createdAt', lastWeekStart, weekStart, { status: 'Draft' }),
    countInRange(RegistryItem, 'createdAt', weekStart, weekEnd),
    countInRange(RegistryItem, 'createdAt', lastWeekStart, weekStart),
    ITRFiling.countDocuments({
      dueDate: { $gte: monthStart, $lt: monthEnd },
      stage: { $ne: 'Processed' },
    }),
    GSTFiling.countDocuments({
      stage: { $ne: 'Acknowledged' },
      dueDate: { $lte: monthEnd },
    }),
    Case.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    sparkline(Case, 'filingDate'),
    sparkline(Hearing, 'date'),
    sparkline(Draft, 'createdAt', SPARK_DAYS, { status: 'Draft' }),
    sparkline(RegistryItem, 'createdAt'),
    sparkline(ITRFiling, 'dueDate'),
    sparkline(GSTFiling, 'dueDate'),
    limitationService.listAlerts(),
  ]);

  const caseStatus = Object.fromEntries(CASE_STATUSES.map((status) => [status, 0]));
  caseStatusRows.forEach((row) => {
    if (row._id && caseStatus[row._id] != null) caseStatus[row._id] = row.n;
  });

  res.json({
    success: true,
    data: {
      totalCases,
      hearingsThisWeek,
      pendingDrafts,
      registryInProgress,
      itrDueThisMonth,
      gstReturnsPending,
      limitationAlerts: limitationAlerts.slice(0, 6),
      limitationCount: limitationAlerts.length,
      caseStatus,
      trends: {
        totalCases: weekTrend(casesThisWeek, casesLastWeek),
        hearingsThisWeek: weekTrend(hearingsThisWeek, hearingsLastWeek),
        pendingDrafts: weekTrend(draftsThisWeek, draftsLastWeek),
        registryInProgress: weekTrend(registryThisWeek, registryLastWeek),
        itrDueThisMonth: null,
        gstReturnsPending: null,
      },
      sparklines: {
        totalCases: casesSpark,
        hearingsThisWeek: hearingsSpark,
        pendingDrafts: draftsSpark,
        registryInProgress: registrySpark,
        itrDueThisMonth: itrSpark,
        gstReturnsPending: gstSpark,
      },
    },
  });
});

module.exports = { getStats };
