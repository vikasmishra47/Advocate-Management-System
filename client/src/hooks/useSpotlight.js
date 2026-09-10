import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { useFinePointer } from './useBreakpoint';

export function useSpotlight() {
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();

  function onMouseMove(e) {
    if (reduce || !fine) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--spot-y', `${((e.clientY - r.top) / r.height) * 100}%`);
  }

  function onMouseLeave(e) {
    e.currentTarget.style.removeProperty('--spot-x');
    e.currentTarget.style.removeProperty('--spot-y');
  }

  return { onMouseMove, onMouseLeave };
}
