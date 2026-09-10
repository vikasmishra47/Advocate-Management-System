import api from './api';

export function register(payload) {
  return api.post('/auth/register', payload).then((r) => r.data.data);
}

export function login(payload) {
  return api.post('/auth/login', payload).then((r) => r.data.data);
}

export function forgotPassword(payload) {
  return api.post('/auth/forgot-password', payload, { skipUnauthorized: true }).then((r) => r.data.data);
}

export function verifyResetOtp(payload) {
  return api.post('/auth/verify-reset-otp', payload, { skipUnauthorized: true }).then((r) => r.data.data);
}

export function resendResetOtp(payload) {
  return api.post('/auth/resend-reset-otp', payload, { skipUnauthorized: true }).then((r) => r.data.data);
}

export function resetPassword(payload) {
  return api.post('/auth/reset-password', payload, { skipUnauthorized: true }).then((r) => r.data.data);
}

export function getMe() {
  return api.get('/auth/me').then((r) => r.data.data);
}

const LOGIN_NOTICE_KEY = 'ams_login_notice';

export function setLoginNotice(message) {
  try {
    if (message) sessionStorage.setItem(LOGIN_NOTICE_KEY, message);
  } catch {
    /* ignore quota / private mode */
  }
}

export function consumeLoginNotice() {
  try {
    const value = sessionStorage.getItem(LOGIN_NOTICE_KEY);
    if (value) sessionStorage.removeItem(LOGIN_NOTICE_KEY);
    return value || '';
  } catch {
    return '';
  }
}
