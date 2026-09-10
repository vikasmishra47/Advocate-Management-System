import { useState } from 'react';
import { MQ } from '../utils/breakpoints';
import { useMediaQuery } from './useMediaQuery';

export function useViewMode(key, fallback = 'table') {
  const isMobile = useMediaQuery(MQ.ltTablet);
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  });
  const [mobileChoice, setMobileChoice] = useState(null);

  function change(next) {
    setMode(next);
    if (isMobile) setMobileChoice(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* ignore */
    }
  }

  const value = isMobile ? mobileChoice || 'table' : mode;
  return [value, change];
}
