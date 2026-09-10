import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { subscribeLoading } from '../utils/loadingBus';
import { EASE } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function RouteProgress() {
  const { pathname, search } = useLocation();
  const reduce = usePrefersReducedMotion();
  const progress = useMotionValue(0);
  const opacity = useMotionValue(0);
  const width = useTransform(progress, [0, 100], ['0%', '100%']);
  const [visible, setVisible] = useState(false);
  const loads = useRef(0);
  const trickle = useRef(null);

  function stopTrickle() {
    if (trickle.current) {
      clearInterval(trickle.current);
      trickle.current = null;
    }
  }

  function start() {
    stopTrickle();
    setVisible(true);
    opacity.set(1);
    progress.set(0);
    animate(progress, 18, { duration: reduce ? 0 : 0.18, ease: EASE });
    trickle.current = setInterval(() => {
      const current = progress.get();
      if (current >= 86) return;
      progress.set(current + Math.max(0.4, (86 - current) * 0.045));
    }, 180);
  }

  function finish() {
    stopTrickle();
    animate(progress, 100, { duration: reduce ? 0 : 0.22, ease: EASE }).then(() => {
      animate(opacity, 0, { duration: reduce ? 0 : 0.2 }).then(() => {
        progress.set(0);
        setVisible(false);
      });
    });
  }

  useEffect(() => {
    start();
    const t = setTimeout(finish, reduce ? 80 : 420);
    return () => {
      clearTimeout(t);
      stopTrickle();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, search]);

  useEffect(() => {
    return subscribeLoading((count) => {
      const prev = loads.current;
      loads.current = count;
      if (count > 0 && prev === 0) start();
      else if (count === 0 && prev > 0) finish();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible && progress.get() === 0) return null;

  return (
    <motion.div className="route-progress" style={{ opacity }} aria-hidden="true">
      <motion.div className="route-progress-bar" style={{ width }} />
    </motion.div>
  );
}
