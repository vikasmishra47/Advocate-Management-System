const ActivityLog = require('../models/ActivityLog');

function actorFrom(req) {
  return {
    actor: req.user?._id,
    actorName: req.user?.name || 'Someone',
  };
}

async function logActivity({ actor, actorName, action, targetType, targetLabel, timestamp }) {
  try {
    await ActivityLog.create({
      actor: actor || undefined,
      actorName: actorName || 'Someone',
      action,
      targetType,
      targetLabel,
      timestamp: timestamp || new Date(),
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Activity log failed:', err.message);
    }
  }
}

function logFromRequest(req, fields) {
  return logActivity({ ...actorFrom(req), ...fields });
}

module.exports = { actorFrom, logActivity, logFromRequest };
