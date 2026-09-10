import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { IconShield } from '@tabler/icons-react';
import FloatingField from '../components/auth/FloatingField';
import AuthSubmitButton from '../components/auth/AuthSubmitButton';
import { useAuth } from '../hooks/useAuth';
import { usePasswordReset } from '../context/PasswordResetContext';
import { forgotPassword } from '../services/authService';
import { forgotPasswordRules, validateFields } from '../utils/validators';
import { friendlyResetError } from '../utils/resetErrors';
import { EASE } from '../utils/motion';

export default function ForgotPasswordPage() {
  const { isAuthenticated, ready, user } = useAuth();
  const { beginReset } = usePasswordReset();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [phase, setPhase] = useState('idle');
  const [shake, setShake] = useState(false);
  const locked = phase !== 'idle';

  if (!ready) {
    return <p className="auth-sub">Checking session…</p>;
  }

  if (isAuthenticated) {
    const to = user?.role === 'client' ? '/portal' : '/';
    return <Navigate to={to} replace />;
  }

  async function submit(e) {
    e.preventDefault();
    const next = validateFields({ email }, forgotPasswordRules);
    setErrors(next);
    if (Object.keys(next).length) return;

    setServerError('');
    setPhase('loading');
    try {
      const data = await forgotPassword({ email: email.trim().toLowerCase() });
      beginReset(email.trim().toLowerCase(), data.otpExpiresAt, data.resendAvailableAt);
      setPhase('success');
      window.setTimeout(() => {
        navigate('/verify-reset-otp', { replace: true });
      }, 480);
    } catch (err) {
      setPhase('idle');
      setShake(true);
      setServerError(friendlyResetError(err));
      window.setTimeout(() => setShake(false), 320);
    }
  }

  return (
    <>
      <div className="auth-card-head">
        <span className="auth-card-emblem" aria-hidden="true">
          <IconShield size={20} stroke={1.6} />
        </span>
        <h1>Forgot your password?</h1>
        <p className="auth-sub">
          Enter the email address associated with your LegalHelp account and we&apos;ll help you
          securely reset your password.
        </p>
      </div>
      <form onSubmit={submit} noValidate aria-label="Forgot password">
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
          ) : null}
        </AnimatePresence>
        <FloatingField
          label="Email Address"
          name="email"
          type="email"
          placeholder="you@chambers.in"
          autoComplete="email"
          value={email}
          error={errors.email}
          disabled={locked}
          onChange={(e) => {
            setEmail(e.target.value);
            if (serverError) setServerError('');
          }}
        />
        <AuthSubmitButton
          phase={phase}
          shake={shake}
          loadingLabel="Sending code..."
          successLabel="Code sent"
        >
          Continue
        </AuthSubmitButton>
      </form>
      <p className="auth-security-note">Your account security is important to us.</p>
      <div className="auth-divider" role="separator">
        <span>or</span>
      </div>
      <p className="auth-footer">
        <span>Remember your password?</span>{' '}
        <Link className="auth-text-link" to="/login">
          Sign in
        </Link>
      </p>
    </>
  );
}
