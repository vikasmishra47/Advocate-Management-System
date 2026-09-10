import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { IconShieldCheck } from '@tabler/icons-react';
import FloatingField from '../components/auth/FloatingField';
import AuthSubmitButton from '../components/auth/AuthSubmitButton';
import { useAuth } from '../hooks/useAuth';
import { useAuthSubmit } from '../hooks/useAuthSubmit';
import { loginRules, validateFields } from '../utils/validators';
import { consumeLoginNotice } from '../services/authService';
import { EASE } from '../utils/motion';

export default function LoginPage() {
  const { login, isAuthenticated, ready, user } = useAuth();
  const location = useLocation();
  const { phase, shake, serverError, setServerError, run, shouldRedirect } = useAuthSubmit(login);
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [notice] = useState(() => consumeLoginNotice() || location.state?.notice || '');
  const locked = phase !== 'idle';

  if (!ready) {
    return <p className="auth-sub">Checking session…</p>;
  }

  if (shouldRedirect(isAuthenticated)) {
    const to = user?.role === 'client' ? '/portal' : location.state?.from?.pathname || '/';
    return <Navigate to={to} replace />;
  }

  async function submit(e) {
    e.preventDefault();
    const next = validateFields(form, loginRules);
    setErrors(next);
    if (Object.keys(next).length) return;
    await run(form);
  }

  return (
    <>
      <div className="auth-card-head">
        <span className="auth-card-emblem" aria-hidden="true">
          <IconShieldCheck size={20} stroke={1.6} />
        </span>
        <h1>Welcome back</h1>
        <p className="auth-sub">Sign in to your LegalHelp workspace</p>
      </div>
      <form onSubmit={submit} noValidate aria-label="Sign in">
        <AnimatePresence>
          {notice && !serverError ? (
            <motion.p
              className="auth-banner-info"
              role="status"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {notice}
            </motion.p>
          ) : null}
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
          stacked
          label="Email"
          name="email"
          type="email"
          placeholder="advocate@sharma.law"
          autoComplete="username"
          value={form.email}
          error={errors.email}
          disabled={locked}
          onChange={(e) => {
            setForm((f) => ({ ...f, email: e.target.value }));
            if (serverError) setServerError('');
          }}
        />
        <FloatingField
          stacked
          label="Password"
          name="password"
          passwordToggle
          autoComplete="current-password"
          value={form.password}
          error={errors.password}
          disabled={locked}
          onChange={(e) => {
            setForm((f) => ({ ...f, password: e.target.value }));
            if (serverError) setServerError('');
          }}
        />
        <div className="auth-inline-row">
          <Link className="auth-text-link" to="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <AuthSubmitButton phase={phase} shake={shake}>
          Sign in
        </AuthSubmitButton>
      </form>
      <div className="auth-divider" role="separator">
        <span>OR</span>
      </div>
      <p className="auth-footer">
        <span>New to the firm? </span>
        <Link className="auth-text-link" to="/register">
          Create an account
        </Link>
      </p>
    </>
  );
}
