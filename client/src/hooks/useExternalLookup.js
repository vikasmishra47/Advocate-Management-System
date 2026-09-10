import { useEffect, useRef, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

function stateFromError(err) {
  if (err.status === 503 || err.data?.code === 'NOT_CONFIGURED') return 'not-configured';
  return 'invalid';
}

/**
 * Debounced live lookup. Failures surface as badge states; callers still save the form.
 */
export function useExternalLookup(value, lookupFn, { delay = 400, isReady, mapData } = {}) {
  const debounced = useDebouncedValue(value, delay);
  const [result, setResult] = useState({ state: 'idle', data: null, error: null });
  const lookupRef = useRef(lookupFn);
  const readyRef = useRef(isReady);
  const mapRef = useRef(mapData);
  lookupRef.current = lookupFn;
  readyRef.current = isReady;
  mapRef.current = mapData;

  useEffect(() => {
    const raw = String(debounced || '').trim();
    if (!raw) {
      setResult({ state: 'idle', data: null, error: null });
      return undefined;
    }
    if (readyRef.current && !readyRef.current(raw)) {
      setResult({ state: 'unverified', data: null, error: null });
      return undefined;
    }

    let cancelled = false;
    setResult((prev) => ({ ...prev, state: 'loading' }));
    lookupRef
      .current(raw)
      .then((data) => {
        if (cancelled) return;
        const mapped = mapRef.current ? mapRef.current(data) : { state: 'valid', data };
        setResult({ state: mapped.state || 'valid', data: mapped.data ?? data, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setResult({
          state: stateFromError(err),
          data: err.data?.details || null,
          error: err,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [debounced]);

  return result;
}
