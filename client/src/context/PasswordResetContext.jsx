import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const EMAIL_KEY = 'ams_pwreset_email';
const TOKEN_KEY = 'ams_pwreset_token';
const OTP_EXPIRES_KEY = 'ams_pwreset_otp_expires';
const RESEND_KEY = 'ams_pwreset_resend_at';

function read(key) {
  try {
    return sessionStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function write(key, value) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    /* private mode */
  }
}

const PasswordResetContext = createContext(null);

export function PasswordResetProvider({ children }) {
  const [email, setEmailState] = useState(() => read(EMAIL_KEY));
  const [resetToken, setResetTokenState] = useState(() => read(TOKEN_KEY));
  const [otpExpiresAt, setOtpExpiresAtState] = useState(() => read(OTP_EXPIRES_KEY));
  const [resendAvailableAt, setResendAvailableAtState] = useState(() => read(RESEND_KEY));

  const setEmail = useCallback((value) => {
    const next = String(value || '')
      .trim()
      .toLowerCase();
    setEmailState(next);
    write(EMAIL_KEY, next);
  }, []);

  const setResetToken = useCallback((value) => {
    const next = String(value || '');
    setResetTokenState(next);
    write(TOKEN_KEY, next);
  }, []);

  const setOtpExpiresAt = useCallback((value) => {
    const next = value ? String(value) : '';
    setOtpExpiresAtState(next);
    write(OTP_EXPIRES_KEY, next);
  }, []);

  const setResendAvailableAt = useCallback((value) => {
    const next = value ? String(value) : '';
    setResendAvailableAtState(next);
    write(RESEND_KEY, next);
  }, []);

  const beginReset = useCallback(
    (nextEmail, expiresAt, resendAt) => {
      setEmail(nextEmail);
      setOtpExpiresAt(expiresAt);
      setResendAvailableAt(resendAt);
      setResetToken('');
    },
    [setEmail, setOtpExpiresAt, setResendAvailableAt, setResetToken]
  );

  const markVerified = useCallback(
    (token) => {
      setResetToken(token);
    },
    [setResetToken]
  );

  const clearReset = useCallback(() => {
    setEmailState('');
    setResetTokenState('');
    setOtpExpiresAtState('');
    setResendAvailableAtState('');
    write(EMAIL_KEY, '');
    write(TOKEN_KEY, '');
    write(OTP_EXPIRES_KEY, '');
    write(RESEND_KEY, '');
  }, []);

  const value = useMemo(
    () => ({
      email,
      resetToken,
      otpExpiresAt,
      resendAvailableAt,
      setEmail,
      setResetToken,
      setOtpExpiresAt,
      setResendAvailableAt,
      beginReset,
      markVerified,
      clearReset,
    }),
    [
      email,
      resetToken,
      otpExpiresAt,
      resendAvailableAt,
      setEmail,
      setResetToken,
      setOtpExpiresAt,
      setResendAvailableAt,
      beginReset,
      markVerified,
      clearReset,
    ]
  );

  return <PasswordResetContext.Provider value={value}>{children}</PasswordResetContext.Provider>;
}

export function usePasswordReset() {
  const ctx = useContext(PasswordResetContext);
  if (!ctx) throw new Error('usePasswordReset must be used within PasswordResetProvider');
  return ctx;
}
