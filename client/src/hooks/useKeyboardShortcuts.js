import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { isTypingTarget } from '../utils/keyboard';

const GO = {
  d: '/',
  c: '/cases',
  l: '/clients',
  f: '/drafts',
  r: '/registry',
  i: '/itr',
  g: '/gst',
  v: '/documents',
  h: '/calendar',
  j: '/delegations',
  e: '/cause-list',
  p: '/reports',
  y: '/research',
  u: '/rate-tables',
};

export function useKeyboardShortcuts() {
  const navigate = useNavigate();
  const {
    commandOpen,
    setCommandOpen,
    shortcutsOpen,
    setShortcutsOpen,
    setNewCaseOpen,
    setClientOpen,
    setDraftOpen,
    setHearingOpen,
  } = useApp();
  const chord = useRef(null);

  useEffect(() => {
    function onKey(e) {
      const typing = isTypingTarget(e.target);
      const meta = e.metaKey || e.ctrlKey;

      if (meta && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setCommandOpen((v) => !v);
        setShortcutsOpen(false);
        return;
      }

      if (e.key === 'Escape') {
        if (commandOpen) {
          e.preventDefault();
          setCommandOpen(false);
          return;
        }
        if (shortcutsOpen) {
          e.preventDefault();
          setShortcutsOpen(false);
        }
        return;
      }

      if (typing || commandOpen) return;

      if (e.key === '?' && !e.repeat) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      if (shortcutsOpen) return;

      const key = e.key.toLowerCase();

      if (chord.current === 'g') {
        chord.current = null;
        const to = GO[key];
        if (to) {
          e.preventDefault();
          navigate(to);
        }
        return;
      }

      if (key === 'g' && !e.repeat) {
        chord.current = 'g';
        window.setTimeout(() => {
          if (chord.current === 'g') chord.current = null;
        }, 700);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (key === 'n') {
        e.preventDefault();
        setNewCaseOpen(true);
      } else if (key === 'a') {
        e.preventDefault();
        setClientOpen(true);
      } else if (key === 'd') {
        e.preventDefault();
        setDraftOpen(true);
      } else if (key === 'h') {
        e.preventDefault();
        setHearingOpen(true);
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    commandOpen,
    shortcutsOpen,
    navigate,
    setCommandOpen,
    setShortcutsOpen,
    setNewCaseOpen,
    setClientOpen,
    setDraftOpen,
    setHearingOpen,
  ]);
}
