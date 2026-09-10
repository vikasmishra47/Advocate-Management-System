import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AppContext = createContext(null);

const TOAST_DURATION = {
  high: 8000,
  normal: 4200,
};

export function AppProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [newCaseOpen, setNewCaseOpen] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [hearingOpen, setHearingOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  const bumpData = useCallback(() => setDataVersion((n) => n + 1), []);

  const removeToast = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', options = {}) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const priority = options.priority || (type === 'error' ? 'high' : 'normal');
      const duration = options.duration ?? TOAST_DURATION[priority] ?? TOAST_DURATION.normal;
      setToasts((list) => [...list, { id, message, type, priority }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const value = useMemo(
    () => ({
      toasts,
      addToast,
      removeToast,
      newCaseOpen,
      setNewCaseOpen,
      clientOpen,
      setClientOpen,
      draftOpen,
      setDraftOpen,
      hearingOpen,
      setHearingOpen,
      commandOpen,
      setCommandOpen,
      shortcutsOpen,
      setShortcutsOpen,
      dataVersion,
      bumpData,
    }),
    [
      toasts,
      addToast,
      removeToast,
      newCaseOpen,
      clientOpen,
      draftOpen,
      hearingOpen,
      commandOpen,
      shortcutsOpen,
      dataVersion,
      bumpData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
