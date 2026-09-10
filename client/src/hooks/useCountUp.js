import { useEffect, useState } from 'react';

export function useCountUp(target, duration = 700) {
  const n = Number(target) || 0;
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!Number.isFinite(n)) {
      setValue(0);
      return undefined;
    }

    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduce || duration <= 0) {
      setValue(n);
      return undefined;
    }

    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setValue(Math.round(n * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [n, duration]);

  return value;
}
