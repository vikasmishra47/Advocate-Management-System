const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { generateToken } = require('../utils/generateToken');
const { sendPasswordResetOtp } = require('../services/emailService');
const { securityLog } = require('../utils/securityLog');
const {
  OTP_TTL_MS,
  RESET_TOKEN_TTL_MS,
  RESEND_COOLDOWN_MS,
  MAX_OTP_ATTEMPTS,
  GENERIC_FORGOT_MESSAGE,
  generateOtp,
  generateResetToken,
  hashResetToken,
  otpMatches,
  dummyOtpHash,
  isStrongPassword,
  passwordStrengthMessage,
  clearOtpFields,
  clearAllPasswordResetFields,
  applyNewOtp,
} = require('../utils/passwordReset');

const RESET_SELECT = '+passwordResetOtpHash +passwordResetTokenHash';

function authPayload(user) {
  const safe = user.toSafeJSON();
  const token = generateToken(user._id, { role: user.role, email: user.email });
  return { user: safe, token };
}

function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase();
}

function forgotPayload(now = new Date()) {
  return {
    message: GENERIC_FORGOT_MESSAGE,
    otpExpiresAt: new Date(now.getTime() + OTP_TTL_MS).toISOString(),
    resendAvailableAt: new Date(now.getTime() + RESEND_COOLDOWN_MS).toISOString(),
  };
}

function withinCooldown(user, now) {
  if (!user?.passwordResetRequestedAt) return false;
  const elapsed = now.getTime() - new Date(user.passwordResetRequestedAt).getTime();
  return elapsed < RESEND_COOLDOWN_MS;
}

async function issueOtpEmail(user, now) {
  const otp = generateOtp();
  applyNewOtp(user, otp, now);
  await user.save();
  try {
    await sendPasswordResetOtp({
      to: user.email,
      otp,
      expiresInMinutes: Math.round(OTP_TTL_MS / 60000),
    });
  } catch (err) {
    securityLog('password_reset_email_failed', { userId: String(user._id) });
    if (process.env.NODE_ENV !== 'test') {
      console.error('Password reset email failed:', err.message);
    }
  }
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, firmName } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = new User({ name, email, role: role || 'advocate', firmName });
  user.password = password;
  await user.save();

  res.status(201).json({ success: true, data: authPayload(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({ success: true, data: authPayload(user) });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user.toSafeJSON() });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const now = new Date();
  const user = await User.findOne({ email }).select(RESET_SELECT);

  if (user && !withinCooldown(user, now)) {
    await issueOtpEmail(user, now);
    securityLog('password_reset_requested', { userId: String(user._id) });
  }

  res.json({ success: true, data: forgotPayload(now) });
});

const resendResetOtp = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const now = new Date();
  const user = await User.findOne({ email }).select(RESET_SELECT);

  if (user && !withinCooldown(user, now)) {
    await issueOtpEmail(user, now);
    securityLog('password_reset_otp_resent', { userId: String(user._id) });
  }

  res.json({ success: true, data: forgotPayload(now) });
});

const verifyResetOtp = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const otp = String(req.body.otp || '').trim();
  const now = new Date();
  const user = await User.findOne({ email }).select(RESET_SELECT);

  const storedHash = user?.passwordResetOtpHash || dummyOtpHash();
  const hasOtp = Boolean(user?.passwordResetOtpHash);
  const expired = hasOtp && user.passwordResetOtpExpiresAt && user.passwordResetOtpExpiresAt.getTime() <= now.getTime();
  const locked = hasOtp && Number(user.passwordResetOtpAttempts || 0) >= MAX_OTP_ATTEMPTS;

  if (!user || !hasOtp) {
    otpMatches(storedHash, otp);
    securityLog('password_reset_otp_failed', { reason: 'missing' });
    throw new ApiError(400, 'That verification code is incorrect. Please try again.', undefined, 'OTP_INVALID');
  }

  if (locked) {
    clearOtpFields(user);
    await user.save();
    securityLog('password_reset_otp_locked', { userId: String(user._id) });
    throw new ApiError(
      400,
      'Too many incorrect attempts. Please request a new verification code.',
      undefined,
      'OTP_LOCKED'
    );
  }

  if (expired) {
    clearOtpFields(user);
    await user.save();
    securityLog('password_reset_otp_failed', { userId: String(user._id), reason: 'expired' });
    throw new ApiError(
      400,
      'That verification code has expired. Please request a new one.',
      undefined,
      'OTP_EXPIRED'
    );
  }

  if (!otpMatches(user.passwordResetOtpHash, otp)) {
    user.passwordResetOtpAttempts = Number(user.passwordResetOtpAttempts || 0) + 1;
    if (user.passwordResetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      clearOtpFields(user);
      await user.save();
      securityLog('password_reset_otp_locked', { userId: String(user._id) });
      throw new ApiError(
        400,
        'Too many incorrect attempts. Please request a new verification code.',
        undefined,
        'OTP_LOCKED'
      );
    }
    await user.save();
    securityLog('password_reset_otp_failed', { userId: String(user._id), reason: 'mismatch' });
    throw new ApiError(400, 'That verification code is incorrect. Please try again.', undefined, 'OTP_INVALID');
  }

  const resetToken = generateResetToken();
  clearOtpFields(user);
  user.passwordResetTokenHash = hashResetToken(resetToken);
  user.passwordResetTokenExpiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_MS);
  await user.save();

  securityLog('password_reset_otp_verified', { userId: String(user._id) });

  res.json({
    success: true,
    data: {
      resetToken,
      resetTokenExpiresAt: user.passwordResetTokenExpiresAt.toISOString(),
    },
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const token = String(req.body.token || '').trim();
  const password = String(req.body.password || '');
  const now = new Date();

  if (!token) {
    throw new ApiError(
      400,
      'Your password reset session has expired. Please start again.',
      undefined,
      'RESET_EXPIRED'
    );
  }

  if (!isStrongPassword(password)) {
    throw new ApiError(422, passwordStrengthMessage(), undefined, 'WEAK_PASSWORD');
  }

  const tokenHash = hashResetToken(token);
  const user = await User.findOne({ passwordResetTokenHash: tokenHash }).select(RESET_SELECT + ' +passwordHash');

  if (!user || !user.passwordResetTokenHash) {
    throw new ApiError(
      400,
      'Your password reset session has expired. Please start again.',
      undefined,
      'RESET_EXPIRED'
    );
  }

  if (!user.passwordResetTokenExpiresAt || user.passwordResetTokenExpiresAt.getTime() <= now.getTime()) {
    clearAllPasswordResetFields(user);
    await user.save();
    throw new ApiError(
      400,
      'Your password reset session has expired. Please start again.',
      undefined,
      'RESET_EXPIRED'
    );
  }

  const previousRole = user.role;
  const previousEmail = user.email;
  const previousName = user.name;

  user.password = password;
  clearAllPasswordResetFields(user);
  await user.save();

  securityLog('password_changed', { userId: String(user._id), via: 'reset' });

  if (user.role !== previousRole || user.email !== previousEmail || user.name !== previousName) {
    securityLog('password_reset_unexpected_field_change', { userId: String(user._id) });
  }

  res.json({
    success: true,
    data: {
      message: 'Your LegalHelp password has been changed successfully. You can now sign in with your new password.',
    },
  });
});

module.exports = { register, login, me, forgotPassword, resendResetOtp, verifyResetOtp, resetPassword };
