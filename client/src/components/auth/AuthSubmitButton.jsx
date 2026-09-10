import { useRef } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { EASE, MAGNET_SPRING } from '../../utils/motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useFinePointer } from '../../hooks/useBreakpoint';

function CheckMark() {
  return (
    <svg className="auth-check" viewBox="0 0 24 24" aria-hidden="true">
      <motion.path
        d="M5 13l4.2 4.2L19 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: EASE }}
      />
    </svg>
  );
}

export default function AuthSubmitButton({
  children,
  phase = 'idle',
  shake = false,
  disabled,
  loadingLabel = 'Signing in…',
  successLabel = 'Signed in',
  showArrow = false,
}) {
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const magnet = !reduce && fine && phase === 'idle';
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, MAGNET_SPRING);
  const springY = useSpring(y, MAGNET_SPRING);

  function onMove(e) {
    if (!magnet || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const t = Math.min(1, dist / 46);
    const max = 5;
    x.set((dx / dist) * max * t);
    y.set((dy / dist) * max * t);
  }

  function onLeave() {
    x.set(0);
    y.set(0);
  }

  const busy = phase !== 'idle';

  return (
    <motion.div
      className="auth-submit-wrap"
      animate={shake && !reduce ? { x: [0, -7, 6, -4, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      <motion.button
        ref={ref}
        type="submit"
        className="btn btn-primary btn-magnetic auth-submit"
        disabled={disabled || busy}
        aria-busy={phase === 'loading'}
        style={magnet ? { x: springX, y: springY } : undefined}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        <AnimatePresence mode="wait" initial={false}>
          {phase === 'loading' ? (
            <motion.span
              key="loading"
              className="auth-submit-inner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.01 : 0.18 }}
            >
              {reduce ? null : <span className="auth-submit-spinner" aria-hidden="true" />}
              {loadingLabel}
            </motion.span>
          ) : phase === 'success' ? (
            <motion.span
              key="success"
              className="auth-submit-inner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.01 : 0.18 }}
            >
              {reduce ? successLabel : <CheckMark />}
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              className="auth-submit-inner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.01 : 0.18 }}
            >
              {children}
              {showArrow ? (
                <span className="auth-submit-arrow" aria-hidden="true">
                  →
                </span>
              ) : null}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </motion.div>
  );
}
