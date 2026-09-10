const inApp = require('../services/inAppNotificationService');
const { sendWhatsApp } = require('../services/notificationService');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const list = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unread === 'true';
  const items = await inApp.listForUser(req.user._id, {
    unreadOnly,
    limit: Number(req.query.limit) || 30,
  });
  const unread = await inApp.listForUser(req.user._id, { unreadOnly: true, limit: 50 });
  res.json({ success: true, data: items, meta: { unreadCount: unread.length } });
});

const markRead = asyncHandler(async (req, res) => {
  const item = await inApp.markRead(req.params.id, req.user._id);
  if (!item) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, data: item });
});

const markAllRead = asyncHandler(async (req, res) => {
  await inApp.markAllRead(req.user._id);
  res.json({ success: true, data: { ok: true } });
});

const sendCaseMessage = asyncHandler(async (req, res) => {
  const item = await Case.findById(req.params.id).populate({ path: 'client', select: 'name phone' });
  if (!item) throw new ApiError(404, 'Case not found');
  const phone = req.body.phone || item.client?.phone;
  if (!phone) throw new ApiError(422, 'No phone number on file for this client');
  const result = await sendWhatsApp({ to: phone, body: req.body.body });
  res.json({ success: true, data: result });
});

module.exports = { list, markRead, markAllRead, sendCaseMessage };
