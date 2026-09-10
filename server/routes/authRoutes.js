const express = require('express');
const { auth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { rateLimit, clientKey, emailFromBody } = require('../middleware/rateLimit');
const {
  registerRules,
  loginRules,
  forgotPasswordRules,
  verifyResetOtpRules,
  resetPasswordRules,
} = require('../utils/validators');
const controller = require('../controllers/authController');

const router = express.Router();

const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  keyFn: (req) => `${clientKey(req)}:${emailFromBody(req)}`,
  message: 'Too many password reset requests. Please try again later.',
});

const resendLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 1,
  keyFn: (req) => `resend:${clientKey(req)}:${emailFromBody(req)}`,
  message: 'Please wait before requesting another verification code.',
});

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyFn: (req) => `verify:${clientKey(req)}:${emailFromBody(req)}`,
  message: 'Too many attempts. Please request a new verification code.',
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyFn: (req) => `reset:${clientKey(req)}`,
  message: 'Too many password reset attempts. Please try again later.',
});

router.post('/register', registerRules, validate, controller.register);
router.post('/login', loginRules, validate, controller.login);
router.get('/me', auth, controller.me);
router.post('/forgot-password', forgotLimiter, forgotPasswordRules, validate, controller.forgotPassword);
router.post('/resend-reset-otp', resendLimiter, forgotPasswordRules, validate, controller.resendResetOtp);
router.post('/verify-reset-otp', verifyLimiter, verifyResetOtpRules, validate, controller.verifyResetOtp);
router.post('/reset-password', resetLimiter, resetPasswordRules, validate, controller.resetPassword);

module.exports = router;
