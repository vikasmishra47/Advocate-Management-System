import { useEffect } from 'react';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { DURATION, EASE } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useBreakpoint } from '../hooks/useBreakpoint';

let modalStack = [];

export default function Modal({ title, children, onClose, wide, size }) {
  const reduce = usePrefersReducedMotion();
  const { isMobile } = useBreakpoint();
  const controls = useDragControls();
  const resolved = size || (wide ? 'wide' : 'default');
  const sheet = isMobile;
  const tall = resolved === 'pdf' || resolved === 'reader';
  const modalClass =
    resolved === 'pdf' ? 'modal modal-pdf' : resolved === 'reader' ? 'modal modal-reader' : 'modal';

  useEffect(() => {
    const prev = document.body.classList.contains('modal-open');
    document.body.classList.add('modal-open');
    const id = {};
    modalStack.push(id);
    const onKey = (e) => {
      if (e.key === 'Escape' && modalStack[modalStack.length - 1] === id) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      if (!prev) document.body.classList.remove('modal-open');
      modalStack = modalStack.filter((item) => item !== id);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const enter = sheet
    ? { y: '100%' }
    : { opacity: 0, scale: 0.97 };
  const shown = sheet ? { y: 0, opacity: 1 } : { opacity: 1, scale: 1 };
  const leave = reduce ? { opacity: 0 } : sheet ? { y: '100%' } : { opacity: 0, scale: 0.97 };

  return (
    <AnimatePresence>
      <motion.div
        className={`modal-backdrop${sheet ? ' is-sheet' : ''}`}
        onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0 : DURATION.fast, ease: EASE }}
      >
        <motion.div
          className={`${modalClass}${sheet ? ` sheet${tall ? ' sheet-full' : ''}` : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'modal-title' : undefined}
          style={!sheet && resolved === 'wide' ? { width: 'min(720px, 100%)' } : undefined}
          drag={sheet && !reduce ? 'y' : false}
          dragControls={controls}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.04, bottom: 0.55 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 90 || info.velocity.y > 650) onClose?.();
          }}
          initial={reduce ? false : enter}
          animate={shown}
          exit={leave}
          transition={{ duration: reduce ? 0 : sheet ? 0.28 : DURATION.fast, ease: EASE }}
        >
          {sheet ? (
            <button
              type="button"
              className="sheet-handle"
              aria-label="Dismiss"
              onPointerDown={(e) => controls.start(e)}
            />
          ) : null}
          {title ? (
            <h2 id="modal-title" className="modal-title">
              {title}
            </h2>
          ) : null}
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
