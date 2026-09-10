const crypto = require('crypto');

const OTP_LENGTH = 6;
const OTP_TTL_MS = 10 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const GENERIC_FORGOT_MESSAGE =
  "If an account exists for this email, we've sent a verification code.";

function pepper() {
  return process.env.JWT_SECRET || 'legalhelp-reset-pepper';
}

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  return crypto.createHmac('sha256', pepper()).update(String(otp)).digest('hex');
}

function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashResetToken(token) {
  return crypto.createHmac('sha256', pepper()).update(String(token)).digest('hex');
}

function timingSafeEqualHex(a, b) {
  if (!a || !b) return false;
  const left = Buffer.from(String(a), 'hex');
  const right = Buffer.from(String(b), 'hex');
  if (left.length !== right.length || left.length === 0) return false;
  return crypto.timingSafeEqual(left, right);
}

function otpMatches(storedHash, otp) {
  return timingSafeEqualHex(storedHash, hashOtp(otp));
}

function resetTokenMatches(storedHash, token) {
  return timingSafeEqualHex(storedHash, hashResetToken(token));
}

function isStrongPassword(password) {
  const value = String(password || '');
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9]/.test(value)
  );
}

function passwordStrengthMessage() {
  return 'Please choose a stronger password.';
}

function dummyOtpHash() {
  return hashOtp('000000');
}

function clearOtpFields(user) {
  user.passwordResetOtpHash = null;
  user.passwordResetOtpExpiresAt = null;
  user.passwordResetOtpAttempts = 0;
}

function clearResetTokenFields(user) {
  user.passwordResetTokenHash = null;
  user.passwordResetTokenExpiresAt = null;
}

function clearAllPasswordResetFields(user) {
  clearOtpFields(user);
  clearResetTokenFields(user);
  user.passwordResetRequestedAt = null;
}

function applyNewOtp(user, otp, now = new Date()) {
  user.passwordResetOtpHash = hashOtp(otp);
  user.passwordResetOtpExpiresAt = new Date(now.getTime() + OTP_TTL_MS);
  user.passwordResetOtpAttempts = 0;
  user.passwordResetRequestedAt = now;
  clearResetTokenFields(user);
}

module.exports = {
  OTP_LENGTH,
  OTP_TTL_MS,
  RESET_TOKEN_TTL_MS,
  RESEND_COOLDOWN_MS,
  MAX_OTP_ATTEMPTS,
  GENERIC_FORGOT_MESSAGE,
  generateOtp,
  hashOtp,
  generateResetToken,
  hashResetToken,
  timingSafeEqualHex,
  otpMatches,
  resetTokenMatches,
  isStrongPassword,
  passwordStrengthMessage,
  dummyOtpHash,
  clearOtpFields,
  clearResetTokenFields,
  clearAllPasswordResetFields,
  applyNewOtp,
};
