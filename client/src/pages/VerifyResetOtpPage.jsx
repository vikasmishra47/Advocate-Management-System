import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { IconShieldCheck } from '@tabler/icons-react';
import OtpInput from '../components/auth/OtpInput';
import AuthSubmitButton from '../components/auth/AuthSubmitButton';
import { useAuth } from '../hooks/useAuth';
import { usePasswordReset } from '../context/PasswordResetContext';
import { resendResetOtp, verifyResetOtp } from '../services/authService';
import { friendlyResetError } from '../utils/resetErrors';
import { EASE } from '../utils/motion';

function formatMmSs(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function VerifyResetOtpPage() {
  const { isAuthenticated, ready, user } = useAuth();
  const { email, otpExpiresAt, resendAvailableAt, setOtpExpiresAt, setResendAvailableAt, markVerified } =
    usePasswordReset();
  const navigate = useNavigate();
  const [otp, setOtp] = useState('');
  const [serverError, setServerError] = useState('');
  const [phase, setPhase] = useState('idle');
  const [resendPhase, setResendPhase] = useState('idle');
  const [shake, setShake] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  if (!ready) {
    return <p className="auth-sub">Checking session…</p>;
  }

  if (isAuthenticated) {
    const to = user?.role === 'client' ? '/portal' : '/';
    return <Navigate to={to} replace />;
  }

  if (!email) {
    return <Navigate to="/forgot-password" replace />;
  }

  const expiresAtMs = otpExpiresAt ? new Date(otpExpiresAt).getTime() : 0;
  const remaining = expiresAtMs - now;
  const expired = remaining <= 0;
  const resendWait = Math.max(0, (resendAvailableAt ? new Date(resendAvailableAt).getTime() : 0) - now);
  const resendReady = resendWait <= 0;
  const locked = phase !== 'idle' || expired;

  async function submit(e) {
    e.preventDefault();
    if (expired) {
      setServerError('Your verification code has expired.');
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setServerError('Enter the 6-digit verification code.');
      return;
    }

    setServerError('');
    setPhase('loading');
    try {
      const data = await verifyResetOtp({ email, otp });
      markVerified(data.resetToken);
      setPhase('success');
      window.setTimeout(() => {
        navigate('/reset-password', { replace: true });
      }, 480);
    } catch (err) {
      setPhase('idle');
      setShake(true);
      setOtp('');
      setServerError(friendlyResetError(err));
      window.setTimeout(() => setShake(false), 320);
    }
  }

  async function resend() {
    if (!resendReady || resendPhase !== 'idle') return;
    setServerError('');
    setResendPhase('loading');
    try {
      const data = await resendResetOtp({ email });
      setOtpExpiresAt(data.otpExpiresAt);
      setResendAvailableAt(data.resendAvailableAt);
      setOtp('');
      setResendPhase('idle');
    } catch (err) {
      setResendPhase('idle');
      setServerError(friendlyResetError(err));
    }
  }

  return (
    <>
      <div className="auth-card-head">
        <span className="auth-card-emblem" aria-hidden="true">
          <IconShieldCheck size={20} stroke={1.6} />
        </span>
        <h1>Verify your account</h1>
        <p className="auth-sub">Enter the 6-digit verification code sent to your registered email address.</p>
      </div>
      <form onSubmit={submit} noValidate aria-label="Verify reset code">
        <AnimatePresence>
          {serverError ? (
            <motion.p
              className="auth-banner-error"
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {serverError}
            </motion.p>
          ) : expired ? (
            <motion.p
              className="auth-banner-error"
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              Your verification code has expired.
            </motion.p>
          ) : null}
        </AnimatePresence>
        <OtpInput value={otp} onChange={setOtp} disabled={locked} error={Boolean(serverError) || expired} />
        <p className="auth-otp-timer" aria-live="polite">
          {expired ? 'Code expired' : `Code expires in ${formatMmSs(remaining)}`}
        </p>
        <AuthSubmitButton
          phase={phase}
          shake={shake}
          disabled={expired || otp.length !== 6}
          loadingLabel="Verifying..."
          successLabel="Verified"
        >
          Verify
        </AuthSubmitButton>
      </form>
      <div className="auth-resend-row">
        <button
          type="button"
          className="auth-text-link auth-text-btn"
          disabled={!resendReady || resendPhase !== 'idle'}
          onClick={resend}
        >
          {resendPhase === 'loading'
            ? 'Sending...'
            : resendReady
              ? 'Resend code'
              : `Resend code in ${Math.ceil(resendWait / 1000)}s`}
        </button>
      </div>
      <p className="auth-footer auth-footer-spaced">
        <Link className="auth-text-link" to="/forgot-password">
          Change email
        </Link>
        <span className="auth-footer-dot" aria-hidden="true">
          ·
        </span>
        <Link className="auth-text-link" to="/login">
          Back
        </Link>
      </p>
    </>
  );
}
