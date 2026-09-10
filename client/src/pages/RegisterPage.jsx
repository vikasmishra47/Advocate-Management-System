import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import FloatingField from '../components/auth/FloatingField';
import AuthSubmitButton from '../components/auth/AuthSubmitButton';
import PasswordStrengthBar from '../components/auth/PasswordStrengthBar';
import { useAuth } from '../hooks/useAuth';
import { useAuthSubmit } from '../hooks/useAuthSubmit';
import { authRules, validateFields } from '../utils/validators';
import { ROLES } from '../utils/constants';
import { EASE } from '../utils/motion';

export default function RegisterPage() {
  const { register, isAuthenticated, ready } = useAuth();
  const { phase, shake, serverError, setServerError, run, shouldRedirect } = useAuthSubmit(register);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'advocate',
    firmName: 'Sharma and Associates',
  });
  const [errors, setErrors] = useState({});
  const locked = phase !== 'idle';

  if (!ready) {
    return <p className="auth-sub">Checking session…</p>;
  }

  if (shouldRedirect(isAuthenticated)) {
    return <Navigate to="/" replace />;
  }

  function set(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    if (serverError) setServerError('');
  }

  async function submit(e) {
    e.preventDefault();
    const next = validateFields(form, authRules);
    setErrors(next);
    if (Object.keys(next).length) return;
    await run(form);
  }

  return (
    <>
      <h1>Create account</h1>
      <p className="auth-sub">Set up a LegalHelp workspace for your chambers.</p>
      <form onSubmit={submit} noValidate>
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
          label="Name"
          name="name"
          autoComplete="name"
          value={form.name}
          error={errors.name}
          disabled={locked}
          onChange={(e) => set('name', e.target.value)}
        />
        <FloatingField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={errors.email}
          disabled={locked}
          onChange={(e) => set('email', e.target.value)}
        />
        <FloatingField
          label="Password"
          name="password"
          passwordToggle
          autoComplete="new-password"
          value={form.password}
          error={errors.password}
          hint={!errors.password && !form.password ? 'At least 8 characters' : undefined}
          disabled={locked}
          onChange={(e) => set('password', e.target.value)}
        />
        <PasswordStrengthBar password={form.password} />
        <label className="float-field is-floated auth-select-field">
          <span className="float-field-label auth-select-label">Role</span>
          <select
            className="float-field-input"
            name="role"
            value={form.role}
            disabled={locked}
            onChange={(e) => set('role', e.target.value)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <FloatingField
          label="Firm name"
          name="firmName"
          autoComplete="organization"
          value={form.firmName}
          disabled={locked}
          onChange={(e) => set('firmName', e.target.value)}
        />
        <AuthSubmitButton
          phase={phase}
          shake={shake}
          loadingLabel="Creating…"
          successLabel="Account created"
        >
          Register
        </AuthSubmitButton>
      </form>
      <div className="auth-divider" role="separator">
        <span>or</span>
      </div>
      <p className="auth-footer">
        <span>Already registered?</span>{' '}
        <Link className="auth-text-link" to="/login">
          Sign in
        </Link>
      </p>
    </>
  );
}
