const KNOWN = new Set([
  'Please enter a valid email address.',
  'Enter the 6-digit verification code.',
  'That verification code is incorrect. Please try again.',
  'That verification code has expired. Please request a new one.',
  'Too many incorrect attempts. Please request a new verification code.',
  'Too many attempts. Please request a new verification code.',
  'Please wait before requesting another verification code.',
  'Too many password reset requests. Please try again later.',
  'Too many password reset attempts. Please try again later.',
  'Your password reset session has expired. Please start again.',
  'Please choose a stronger password.',
  'Passwords do not match.',
  "If an account exists for this email, we've sent a verification code.",
]);

const BY_CODE = {
  OTP_INVALID: 'That verification code is incorrect. Please try again.',
  OTP_EXPIRED: 'That verification code has expired. Please request a new one.',
  OTP_LOCKED: 'Too many attempts. Please request a new verification code.',
  RESET_EXPIRED: 'Your password reset session has expired. Please start again.',
  WEAK_PASSWORD: 'Please choose a stronger password.',
  RATE_LIMITED: 'Too many attempts. Please request a new verification code.',
};

export function friendlyResetError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  const code = err.data?.code || err.code;
  if (code && BY_CODE[code]) return BY_CODE[code];
  const firstField = err.errors?.[0]?.message;
  if (firstField && KNOWN.has(firstField)) return firstField;
  if (err.status === 422 && firstField) {
    if (/email/i.test(firstField)) return 'Please enter a valid email address.';
    if (/otp/i.test(firstField)) return 'Enter the 6-digit verification code.';
    if (/password/i.test(firstField)) return 'Please choose a stronger password.';
  }
  if (err.status === 429) {
    return err.message && KNOWN.has(err.message) ? err.message : 'Too many attempts. Please try again shortly.';
  }
  if (KNOWN.has(err.message)) return err.message;
  return fallback;
}
