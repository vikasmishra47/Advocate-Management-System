import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { IconLock, IconShieldCheck } from '@tabler/icons-react';
import FloatingField from '../components/auth/FloatingField';
import AuthSubmitButton from '../components/auth/AuthSubmitButton';
import PasswordStrengthBar from '../components/auth/PasswordStrengthBar';
import PasswordRequirements from '../components/auth/PasswordRequirements';
import { useAuth } from '../hooks/useAuth';
import { usePasswordReset } from '../context/PasswordResetContext';
import { resetPassword } from '../services/authService';
import { resetPasswordRules, validateFields } from '../utils/validators';
import { friendlyResetError } from '../utils/resetErrors';
import { EASE } from '../utils/motion';

export default function ResetPasswordPage() {
  const { isAuthenticated, ready, user } = useAuth();
  const { resetToken, clearReset } = usePasswordReset();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [phase, setPhase] = useState('idle');
  const [shake, setShake] = useState(false);
  const [done, setDone] = useState(false);
  const locked = phase !== 'idle';

  useEffect(() => {
    if (!done) return undefined;
    const id = window.setTimeout(() => navigate('/login', { replace: true }), 8000);
    return () => window.clearTimeout(id);
  }, [done, navigate]);

  if (!ready) {
    return <p className="auth-sub">Checking session…</p>;
  }

  if (isAuthenticated) {
    const to = user?.role === 'client' ? '/portal' : '/';
    return <Navigate to={to} replace />;
  }

  if (done) {
    return (
      <>
        <div className="auth-card-head">
          <span className="auth-card-emblem is-success" aria-hidden="true">
            <IconShieldCheck size={22} stroke={1.6} />
          </span>
          <h1>Password updated successfully</h1>
          <p className="auth-sub">
            Your LegalHelp password has been changed successfully. You can now sign in with your new
            password.
          </p>
        </div>
        <Link className="btn btn-primary auth-submit" to="/login" replace>
          Return to Sign in
        </Link>
        <p className="auth-security-note">Your account is secure with your new password.</p>
      </>
    );
  }

  if (!resetToken) {
    return (
      <>
        <div className="auth-card-head">
          <span className="auth-card-emblem" aria-hidden="true">
            <IconLock size={20} stroke={1.6} />
          </span>
          <h1>Reset session expired</h1>
          <p className="auth-sub">Your password reset session has expired. Please start again.</p>
        </div>
        <Link className="btn btn-primary auth-submit" to="/forgot-password">
          Request a new reset link
        </Link>
      </>
    );
  }

  function set(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    if (serverError) setServerError('');
  }

  async function submit(e) {
    e.preventDefault();
    const next = validateFields(form, resetPasswordRules);
    setErrors(next);
    if (Object.keys(next).length) return;
    if (form.password !== form.confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match.' });
      return;
    }

    setServerError('');
    setPhase('loading');
    try {
      await resetPassword({ token: resetToken, password: form.password });
      clearReset();
      setPhase('success');
      window.setTimeout(() => setDone(true), 480);
    } catch (err) {
      setPhase('idle');
      setShake(true);
      setServerError(friendlyResetError(err, 'Your password reset session has expired. Please start again.'));
      window.setTimeout(() => setShake(false), 320);
    }
  }

  return (
    <>
      <div className="auth-card-head">
        <span className="auth-card-emblem" aria-hidden="true">
          <IconLock size={20} stroke={1.6} />
        </span>
        <h1>Create a new password</h1>
        <p className="auth-sub">Choose a strong password for your LegalHelp account.</p>
      </div>
      <form onSubmit={submit} noValidate aria-label="Create a new password">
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
          label="New Password"
          name="password"
          passwordToggle
          autoComplete="new-password"
          value={form.password}
          error={errors.password}
          disabled={locked}
          onChange={(e) => set('password', e.target.value)}
        />
        <PasswordStrengthBar password={form.password} />
        <PasswordRequirements password={form.password} />
        <FloatingField
          label="Confirm New Password"
          name="confirmPassword"
          passwordToggle
          autoComplete="new-password"
          value={form.confirmPassword}
          error={errors.confirmPassword}
          disabled={locked}
          onChange={(e) => set('confirmPassword', e.target.value)}
        />
        <AuthSubmitButton
          phase={phase}
          shake={shake}
          loadingLabel="Updating password..."
          successLabel="Password updated"
        >
          Update password
        </AuthSubmitButton>
      </form>
    </>
  );
}
