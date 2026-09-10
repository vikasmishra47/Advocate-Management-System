const Case = require('../models/Case');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { LIMITATION_THRESHOLDS, STAFF_ROLES } = require('../utils/constants');
const { daysUntil, startOfDay } = require('../utils/dates');

function urgencyFor(days) {
  if (days == null) return 'none';
  if (days < 0) return 'overdue';
  if (days === 0) return 'due-today';
  if (days <= 7) return 'urgent';
  if (days <= 14) return 'soon';
  if (days <= 30) return 'upcoming';
  return 'ok';
}

function badgeFor(days) {
  if (days == null) return null;
  if (days < 0) return 'Overdue';
  if (days === 0) return 'Due today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

function toAlert(item) {
  const days = daysUntil(item.limitationDate);
  return {
    ...item.toObject(),
    daysRemaining: days,
    urgency: urgencyFor(days),
    badge: badgeFor(days),
  };
}

async function listAlerts({ includeClosed = false } = {}) {
  const filter = { limitationDate: { $ne: null } };
  if (!includeClosed) filter.status = { $ne: 'Closed' };
  const items = await Case.find(filter)
    .populate({ path: 'client', select: 'name' })
    .populate({ path: 'assignedTo', select: 'name email role' })
    .sort({ limitationDate: 1 });

  return items
    .map(toAlert)
    .filter((row) => row.daysRemaining != null && row.daysRemaining <= 30)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
}

async function staffRecipients() {
  return User.find({ role: { $in: STAFF_ROLES } }).select('_id');
}

async function alreadyNotified(caseId, threshold) {
  return Notification.findOne({
    type: 'limitation',
    'meta.caseId': String(caseId),
    'meta.threshold': threshold,
  });
}

async function runDailyCheck() {
  const open = await Case.find({
    limitationDate: { $ne: null },
    status: { $ne: 'Closed' },
  }).populate({ path: 'client', select: 'name' });

  const staff = await staffRecipients();
  let created = 0;
  const today = startOfDay();

  for (const item of open) {
    const days = daysUntil(item.limitationDate, today);
    if (days == null) continue;

    let threshold = null;
    if (days < 0) threshold = 'overdue';
    else if (LIMITATION_THRESHOLDS.includes(days)) threshold = days;
    if (threshold == null) continue;

    const exists = await alreadyNotified(item._id, threshold);
    if (exists) continue;

    const title =
      days < 0
        ? `Limitation passed — ${item.caseNumber}`
        : `Limitation in ${days} day${days === 1 ? '' : 's'} — ${item.caseNumber}`;
    const body = `${item.client?.name || 'Client'} · ${item.title}. ${item.limitationDescription || 'Limitation window closing.'}`;

    await Notification.insertMany(
      staff.map((user) => ({
        user: user._id,
        type: 'limitation',
        title,
        body,
        link: '/limitations',
        meta: { caseId: String(item._id), threshold },
      }))
    );
    created += staff.length;
  }

  return { created };
}

module.exports = { listAlerts, runDailyCheck, urgencyFor, badgeFor };
