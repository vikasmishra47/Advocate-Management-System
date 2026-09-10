const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { securityLog } = require('../utils/securityLog');
const {
  isStrongPassword,
  passwordStrengthMessage,
  clearAllPasswordResetFields,
} = require('../utils/passwordReset');

const RESET_SELECT = '+passwordHash +passwordResetOtpHash +passwordResetTokenHash';

function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase();
}

const getAll = asyncHandler(async (_req, res) => {
  const users = await User.find().select('name email role firmName').sort({ name: 1 });
  res.json({ success: true, data: users });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user.toSafeJSON() });
});

const updateMe = asyncHandler(async (req, res) => {
  const name = req.body.name != null ? String(req.body.name).trim() : req.user.name;
  const firmName = req.body.firmName != null ? String(req.body.firmName).trim() : req.user.firmName;
  const email = req.body.email != null ? normalizeEmail(req.body.email) : req.user.email;

  if (!name) {
    throw new ApiError(422, 'Name is required');
  }

  const emailChanging = email !== req.user.email;
  const user = await User.findById(req.user._id).select(RESET_SELECT);
  if (!user) {
    throw new ApiError(401, 'User no longer exists');
  }

  if (emailChanging) {
    const currentPassword = req.body.currentPassword;
    if (!currentPassword) {
      throw new ApiError(422, 'Current password is required to change email');
    }
    if (!(await user.comparePassword(currentPassword))) {
      throw new ApiError(401, 'Current password is incorrect');
    }
    const taken = await User.findOne({ email, _id: { $ne: user._id } });
    if (taken) {
      throw new ApiError(409, 'An account with this email already exists');
    }
    user.email = email;
  }

  user.name = name;
  user.firmName = firmName;
  await user.save();

  res.json({ success: true, data: user.toSafeJSON() });
});

const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  const confirmNewPassword = String(req.body.confirmNewPassword || '');

  if (newPassword !== confirmNewPassword) {
    throw new ApiError(422, 'New password and confirmation do not match');
  }
  if (newPassword === currentPassword) {
    throw new ApiError(422, 'New password must be different from the current password');
  }
  if (newPassword.length < 8 || !isStrongPassword(newPassword)) {
    throw new ApiError(422, passwordStrengthMessage(), undefined, 'WEAK_PASSWORD');
  }

  const user = await User.findById(req.user._id).select(RESET_SELECT);
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  clearAllPasswordResetFields(user);
  await user.save();

  securityLog('password_changed', { userId: String(user._id), via: 'account_settings' });

  res.json({
    success: true,
    data: {
      message: 'Password updated',
      requiresReauth: true,
    },
  });
});

module.exports = { getAll, getMe, updateMe, changePassword };
