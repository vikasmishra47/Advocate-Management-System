import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { MAGNET_SPRING } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useFinePointer } from '../hooks/useBreakpoint';

export default function PrimaryButton({ children, className = '', type = 'button', onClick, ...props }) {
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();
  const magnet = !reduce && fine;
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, MAGNET_SPRING);
  const springY = useSpring(y, MAGNET_SPRING);
  const [ripple, setRipple] = useState(null);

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

  function handleClick(e) {
    if (magnet && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setRipple({
        key: Date.now(),
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
    onClick?.(e);
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      className={`btn btn-primary btn-magnetic ${className}`.trim()}
      style={magnet ? { x: springX, y: springY } : undefined}
      {...props}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={handleClick}
    >
      {children}
      {ripple ? (
        <span
          key={ripple.key}
          className="btn-ripple"
          style={{ left: ripple.x, top: ripple.y }}
          onAnimationEnd={() => setRipple(null)}
        />
      ) : null}
    </motion.button>
  );
}
