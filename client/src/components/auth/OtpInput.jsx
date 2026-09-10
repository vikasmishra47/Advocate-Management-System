import { useEffect, useRef } from 'react';

export default function OtpInput({ value, onChange, disabled, error, autoFocus = true }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => String(value || '')[i] || '');

  useEffect(() => {
    if (autoFocus && !disabled) {
      refs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  function setDigit(index, char) {
    const next = digits.slice();
    next[index] = char;
    onChange(next.join('').slice(0, 6));
  }

  function onPaste(e) {
    e.preventDefault();
    if (disabled) return;
    const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!text) return;
    onChange(text);
    const focusAt = Math.min(text.length, 5);
    refs.current[focusAt]?.focus();
  }

  function onKeyDown(e, index) {
    if (disabled) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[index]) {
        setDigit(index, '');
      } else if (index > 0) {
        setDigit(index - 1, '');
        refs.current[index - 1]?.focus();
      }
      return;
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      refs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  function onInput(e, index) {
    if (disabled) return;
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      setDigit(index, '');
      return;
    }
    if (raw.length > 1) {
      const merged = (digits.join('').slice(0, index) + raw).replace(/\D/g, '').slice(0, 6);
      onChange(merged);
      refs.current[Math.min(merged.length, 5)]?.focus();
      return;
    }
    setDigit(index, raw);
    if (index < 5) refs.current[index + 1]?.focus();
  }

  return (
    <div className={`otp-boxes${error ? ' is-error' : ''}${disabled ? ' is-disabled' : ''}`}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          className="otp-box"
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          aria-label={`Digit ${index + 1} of 6`}
          aria-invalid={Boolean(error)}
          value={digit}
          disabled={disabled}
          onChange={(e) => onInput(e, index)}
          onKeyDown={(e) => onKeyDown(e, index)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
