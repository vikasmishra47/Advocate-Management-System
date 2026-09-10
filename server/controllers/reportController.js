const Case = require('../models/Case');
const Invoice = require('../models/Invoice');
const Task = require('../models/Task');
const User = require('../models/User');
const { CASE_STATUSES, CASE_OUTCOMES, STAFF_ROLES } = require('../utils/constants');
const asyncHandler = require('../utils/asyncHandler');

const getReports = asyncHandler(async (_req, res) => {
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: d.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
      start: d,
      end: new Date(d.getFullYear(), d.getMonth() + 1, 1),
      paid: 0,
      outstanding: 0,
    });
  }

  const invoices = await Invoice.find({
    createdAt: { $gte: months[0].start },
  }).select('status total createdAt paidDate');

  invoices.forEach((inv) => {
    const d = new Date(inv.paidDate || inv.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const row = months.find((m) => m.key === key);
    if (!row) return;
    if (inv.status === 'Paid') row.paid += inv.total || 0;
    else row.outstanding += inv.total || 0;
  });

  const [courtRows, statusRows, outcomeRows, staff] = await Promise.all([
    Case.aggregate([{ $group: { _id: '$court', n: { $sum: 1 } } }]),
    Case.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Case.aggregate([{ $group: { _id: '$caseOutcome', n: { $sum: 1 } } }]),
    User.find({ role: { $in: STAFF_ROLES } }).select('name role'),
  ]);

  const casesByCourt = courtRows.map((row) => ({ name: row._id, value: row.n }));
  const casesByStatus = CASE_STATUSES.map((status) => ({
    name: status,
    value: statusRows.find((r) => r._id === status)?.n || 0,
  }));
  const winLoss = CASE_OUTCOMES.map((outcome) => ({
    name: outcome,
    value: outcomeRows.find((r) => r._id === outcome)?.n || 0,
  }));

  const caseCounts = await Case.aggregate([{ $group: { _id: '$assignedTo', n: { $sum: 1 } } }]);
  const taskCounts = await Task.aggregate([
    { $match: { completed: false } },
    { $group: { _id: '$assignedTo', n: { $sum: 1 } } },
  ]);
  const caseMap = Object.fromEntries(caseCounts.map((r) => [String(r._id), r.n]));
  const taskMap = Object.fromEntries(taskCounts.map((r) => [String(r._id), r.n]));

  const workload = staff.map((user) => ({
    user: user._id,
    name: user.name,
    role: user.role,
    cases: caseMap[String(user._id)] || 0,
    openTasks: taskMap[String(user._id)] || 0,
  }));

  res.json({
    success: true,
    data: {
      revenueByMonth: months.map(({ key, label, paid, outstanding }) => ({ key, label, paid, outstanding })),
      casesByCourt,
      casesByStatus,
      winLoss,
      workload,
    },
  });
});

module.exports = { getReports };
