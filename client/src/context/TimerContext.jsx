import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createTimeEntry, getRunningTimer, stopTimeEntry } from '../services/timeEntryService';
import { useAuth } from '../context/AuthContext';

const TimerContext = createContext(null);

function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TimerProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [entry, setEntry] = useState(null);
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(Date.now());
  const pausedAccum = useRef(0);
  const pauseStarted = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || user?.role === 'client') return undefined;
    let cancelled = false;
    getRunningTimer()
      .then((running) => {
        if (!cancelled && running) setEntry(running);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.role]);

  useEffect(() => {
    if (!entry || paused) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [entry, paused]);

  const start = useCallback(async (caseItem, description = 'Live timer') => {
    const created = await createTimeEntry({
      case: caseItem._id,
      description,
      startTime: new Date().toISOString(),
      billable: true,
    });
    pausedAccum.current = 0;
    pauseStarted.current = null;
    setPaused(false);
    setEntry(created);
    setNow(Date.now());
    return created;
  }, []);

  const pause = useCallback(() => {
    if (!entry || paused) return;
    pauseStarted.current = Date.now();
    setPaused(true);
  }, [entry, paused]);

  const resume = useCallback(() => {
    if (!paused) return;
    if (pauseStarted.current) pausedAccum.current += Date.now() - pauseStarted.current;
    pauseStarted.current = null;
    setPaused(false);
    setNow(Date.now());
  }, [paused]);

  const stop = useCallback(async () => {
    if (!entry) return null;
    const stopped = await stopTimeEntry(entry._id);
    setEntry(null);
    setPaused(false);
    pausedAccum.current = 0;
    return stopped;
  }, [entry]);

  const elapsedMs = useMemo(() => {
    if (!entry) return 0;
    const startAt = new Date(entry.startTime).getTime();
    const pauseExtra = paused && pauseStarted.current ? Date.now() - pauseStarted.current : 0;
    return Math.max(0, now - startAt - pausedAccum.current - pauseExtra);
  }, [entry, now, paused]);

  const value = useMemo(
    () => ({
      entry,
      running: Boolean(entry) && !paused,
      paused,
      display: formatElapsed(elapsedMs),
      start,
      pause,
      resume,
      stop,
    }),
    [entry, paused, elapsedMs, start, pause, resume, stop]
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
}
