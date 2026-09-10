const { runDailyCheck } = require('../services/limitationService');
const { runHearingReminders } = require('../services/inAppNotificationService');
const { runCaseStatusSync } = require('./caseStatusSync');
const Invoice = require('../models/Invoice');
const { startOfDay } = require('../utils/dates');

function startScheduler() {
  if (process.env.NODE_ENV === 'test') return null;
  if (process.env.DISABLE_CRON === '1') return null;

  let cron;
  try {
    cron = require('node-cron');
  } catch {
    console.warn('node-cron is not installed; scheduled jobs are disabled');
    return null;
  }

  const tz = 'Asia/Kolkata';

  cron.schedule(
    '15 7 * * *',
    async () => {
      try {
        const result = await runDailyCheck();
        console.log(`Limitation check: ${result.created} notifications`);
      } catch (err) {
        console.error('Limitation cron failed:', err.message);
      }
    },
    { timezone: tz }
  );

  cron.schedule(
    '0 8 * * *',
    async () => {
      try {
        const result = await runHearingReminders();
        console.log(`Hearing reminders: ${JSON.stringify(result)}`);
      } catch (err) {
        console.error('Hearing reminder cron failed:', err.message);
      }
    },
    { timezone: tz }
  );

  cron.schedule(
    '30 6 * * *',
    async () => {
      try {
        const today = startOfDay();
        const result = await Invoice.updateMany(
          { status: 'Sent', dueDate: { $lt: today } },
          { status: 'Overdue' }
        );
        if (result.modifiedCount) {
          console.log(`Marked ${result.modifiedCount} invoices overdue`);
        }
      } catch (err) {
        console.error('Overdue invoice cron failed:', err.message);
      }
    },
    { timezone: tz }
  );

  cron.schedule(
    '0 7 * * *',
    async () => {
      try {
        const result = await runCaseStatusSync();
        if (result.skipped) {
          console.log(`Case status sync skipped — ${result.reason}`);
        } else {
          console.log(`Case status sync: ${JSON.stringify(result)}`);
        }
      } catch (err) {
        console.error('Case status sync cron failed:', err.message);
      }
    },
    { timezone: tz }
  );

  return true;
}

module.exports = { startScheduler };
