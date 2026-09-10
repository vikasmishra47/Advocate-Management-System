import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { EASE } from '../../utils/motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export default function FloatingField({
  label,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  placeholder,
  autoComplete,
  name,
  id: idProp,
  passwordToggle = false,
  disabled = false,
  leadingIcon = null,
  stacked = false,
}) {
  const uid = useId();
  const id = idProp || uid;
  const reduce = usePrefersReducedMotion();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const filled = String(value || '').length > 0;
  const floated = focused || filled;
  const inputType = passwordToggle ? (visible ? 'text' : 'password') : type;

  return (
    <div
      className={`float-field${error ? ' is-error' : ''}${focused ? ' is-focused' : ''}${floated ? ' is-floated' : ''}${
        passwordToggle ? ' has-eye' : ''
      }${leadingIcon && !stacked ? ' has-lead' : ''}${stacked ? ' is-stacked' : ''}`}
    >
      <label className="float-field-shell" htmlFor={id}>
        {stacked ? <span className="float-field-label">{label}</span> : null}
        {leadingIcon && !stacked ? (
          <span className="float-field-lead" aria-hidden="true">
            {leadingIcon}
          </span>
        ) : null}
        <input
          id={id}
          name={name}
          className="float-field-input"
          type={inputType}
          value={value}
          disabled={disabled}
          placeholder={placeholder || undefined}
          autoComplete={autoComplete}
          inputMode={type === 'email' ? 'email' : undefined}
          spellCheck={type === 'email' ? false : undefined}
          autoCapitalize={type === 'email' ? 'none' : undefined}
          aria-label={stacked ? undefined : label}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {stacked ? null : (
          <motion.span
            className="float-field-label"
            aria-hidden="true"
            initial={false}
            animate={
              floated
                ? { y: 2, fontSize: 10, opacity: 1 }
                : { y: 28, fontSize: 13, opacity: 0.78 }
            }
            transition={reduce ? { duration: 0.01 } : { duration: 0.22, ease: EASE }}
          >
            {label}
          </motion.span>
        )}
      </label>
      {passwordToggle ? (
        <button
          type="button"
          className="float-field-eye"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((v) => !v)}
          tabIndex={0}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={visible ? 'hide' : 'show'}
              className="float-field-eye-icon"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.01 : 0.16 }}
            >
              {visible ? <IconEyeOff size={16} stroke={1.8} /> : <IconEye size={16} stroke={1.8} />}
            </motion.span>
          </AnimatePresence>
        </button>
      ) : null}
      {error ? (
        <span className="field-error" id={`${id}-err`}>
          {error}
        </span>
      ) : hint ? (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}
