import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DURATION, EASE, SPRING } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { isMacPlatform } from '../utils/keyboard';

const GROUPS = [
  {
    heading: 'General',
    items: [
      { keys: ['mod', 'K'], label: 'Open command palette' },
      { keys: ['?'], label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], label: 'Close palette, overlay, or modal' },
    ],
  },
  {
    heading: 'Actions',
    items: [
      { keys: ['N'], label: 'New case' },
      { keys: ['A'], label: 'Add client' },
      { keys: ['D'], label: 'Generate draft' },
      { keys: ['H'], label: 'Add hearing' },
    ],
  },
  {
    heading: 'Go to',
    items: [
      { keys: ['G', 'D'], label: 'Dashboard' },
      { keys: ['G', 'C'], label: 'Cases' },
      { keys: ['G', 'L'], label: 'Clients' },
      { keys: ['G', 'F'], label: 'Drafts' },
      { keys: ['G', 'R'], label: 'Registry' },
      { keys: ['G', 'I'], label: 'ITR' },
      { keys: ['G', 'G'], label: 'GST' },
      { keys: ['G', 'V'], label: 'Document' },
      { keys: ['G', 'H'], label: 'Hearings' },
      { keys: ['G', 'J'], label: 'Delegations' },
      { keys: ['G', 'E'], label: 'Cause list' },
      { keys: ['G', 'P'], label: 'Reports' },
      { keys: ['G', 'Y'], label: 'Legal research' },
      { keys: ['G', 'U'], label: 'Update rates' },
    ],
  },
  {
    heading: 'Lists',
    items: [
      { keys: ['↑', '↓'], label: 'Move between table rows' },
      { keys: ['Enter'], label: 'Open the selected row' },
    ],
  },
];

function Key({ value }) {
  const mac = isMacPlatform();
  const label = value === 'mod' ? (mac ? '⌘' : 'Ctrl') : value;
  return <kbd className="kbd">{label}</kbd>;
}

export default function ShortcutsOverlay({ open, onClose }) {
  const reduce = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  if (!mounted && !open) return null;

  return (
    <AnimatePresence onExitComplete={() => setMounted(false)}>
      {open ? (
        <motion.div
          className="modal-backdrop"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reduce ? 0 : DURATION.fast, ease: EASE }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
        >
          <motion.div
            className="modal shortcuts-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-title"
            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: reduce ? 0 : DURATION.fast, ease: EASE }}
          >
            <h2 id="shortcuts-title" className="modal-title">
              Keyboard shortcuts
            </h2>
            <div className="shortcuts-grid">
              {GROUPS.map((group) => (
                <section key={group.heading} className="shortcuts-group">
                  <h3>{group.heading}</h3>
                  <ul>
                    {group.items.map((item) => (
                      <motion.li key={item.label} layout transition={reduce ? { duration: 0 } : SPRING}>
                        <span className="shortcut-keys">
                          {item.keys.map((k, i) => (
                            <span key={`${k}-${i}`}>
                              {i > 0 ? <span className="shortcut-then">then</span> : null}
                              <Key value={k} />
                            </span>
                          ))}
                        </span>
                        <span>{item.label}</span>
                      </motion.li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
