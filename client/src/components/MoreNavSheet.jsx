import { NavLink } from 'react-router-dom';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { MORE_GROUPS } from '../utils/nav';
import { DURATION, EASE } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function MoreNavSheet({ open, onClose }) {
  const reduce = usePrefersReducedMotion();
  const controls = useDragControls();

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="sheet-backdrop"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : DURATION.fast, ease: EASE }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            id="more-nav-sheet"
            className="bottom-sheet more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="More destinations"
            drag={reduce ? false : 'y'}
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 650) onClose();
            }}
            initial={reduce ? false : { y: '100%' }}
            animate={{ y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={{ duration: reduce ? 0 : 0.28, ease: EASE }}
          >
            <button
              type="button"
              className="sheet-handle"
              aria-label="Dismiss"
              onPointerDown={(e) => controls.start(e)}
            />
            <div className="more-sheet-body">
              {MORE_GROUPS.map((group) => (
                <section key={group.id} className="more-sheet-group">
                  <h2>{group.label}</h2>
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) => `more-sheet-item${isActive ? ' active' : ''}`}
                      onClick={onClose}
                    >
                      <item.icon size={18} stroke={1.6} />
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </section>
              ))}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
