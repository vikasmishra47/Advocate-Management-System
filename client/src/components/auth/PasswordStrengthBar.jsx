import { motion } from 'framer-motion';
import { scorePassword } from '../../utils/passwordStrength';
import { EASE } from '../../utils/motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export default function PasswordStrengthBar({ password }) {
  const reduce = usePrefersReducedMotion();
  const { pct, label, tone } = scorePassword(password);
  if (!password) return null;

  return (
    <div className="auth-strength" aria-live="polite">
      <div className="auth-strength-track">
        <motion.span
          className={`auth-strength-fill tone-${tone}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={reduce ? { duration: 0.01 } : { duration: 0.35, ease: EASE }}
        />
      </div>
      <span className={`auth-strength-label tone-${tone}`}>{label}</span>
    </div>
  );
}
