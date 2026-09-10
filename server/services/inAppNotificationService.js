const Notification = require('../models/Notification');
const Hearing = require('../models/Hearing');
const User = require('../models/User');
const { STAFF_ROLES } = require('../utils/constants');
const { startOfDay, addDays } = require('../utils/dates');
const { isConfigured, sendWhatsApp, hearingReminderBody } = require('./notificationService');

async function createForStaff({ type, title, body, link, meta }) {
  const staff = await User.find({ role: { $in: STAFF_ROLES } }).select('_id');
  if (!staff.length) return 0;
  await Notification.insertMany(
    staff.map((user) => ({
      user: user._id,
      type: type || 'system',
      title,
      body: body || '',
      link: link || '',
      meta: meta || {},
    }))
  );
  return staff.length;
}

async function listForUser(userId, { unreadOnly = false, limit = 30 } = {}) {
  const filter = { user: userId };
  if (unreadOnly) filter.read = false;
  return Notification.find(filter).sort({ createdAt: -1 }).limit(Math.min(50, limit));
}

async function markRead(id, userId) {
  return Notification.findOneAndUpdate({ _id: id, user: userId }, { read: true }, { new: true });
}

async function markAllRead(userId) {
  await Notification.updateMany({ user: userId, read: false }, { read: true });
}

function hearingDayRange(offsetDays) {
  const start = addDays(startOfDay(), offsetDays);
  const end = addDays(start, 1);
  return { date: { $gte: start, $lt: end } };
}

async function runHearingReminders() {
  if (!isConfigured()) {
    return { sent: 0, skipped: 'not_configured' };
  }

  const populate = {
    path: 'case',
    select: 'title caseNumber client',
    populate: { path: 'client', select: 'name phone' },
  };

  const twoDay = await Hearing.find({ ...hearingDayRange(2), reminder2DaySent: { $ne: true } }).populate(populate);
  const morning = await Hearing.find({ ...hearingDayRange(0), reminderMorningSent: { $ne: true } }).populate(populate);

  let sent = 0;
  let failed = 0;

  async function sendBatch(items, kind, flag) {
    for (const hearing of items) {
      const phone = hearing.case?.client?.phone;
      if (!phone) continue;
      try {
        await sendWhatsApp({ to: phone, body: hearingReminderBody(hearing, kind) });
        hearing[flag] = true;
        await hearing.save();
        sent += 1;
      } catch (err) {
        failed += 1;
        if (process.env.NODE_ENV !== 'test') {
          console.error('Hearing reminder failed:', err.message);
        }
      }
    }
  }

  await sendBatch(twoDay, '2day', 'reminder2DaySent');
  await sendBatch(morning, 'morning', 'reminderMorningSent');
  return { sent, failed };
}

module.exports = { createForStaff, listForUser, markRead, markAllRead, runHearingReminders };
