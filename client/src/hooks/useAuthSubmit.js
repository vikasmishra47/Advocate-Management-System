import { useCallback, useRef, useState } from 'react';

const SUCCESS_HOLD_MS = 560;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Holds the auth screen through the success morph so Navigate does not
 * fire the instant the token is persisted.
 */
export function useAuthSubmit(action) {
  const holdNav = useRef(false);
  const [phase, setPhase] = useState('idle');
  const [shake, setShake] = useState(false);
  const [serverError, setServerError] = useState('');
  const [, setTick] = useState(0);

  const shouldRedirect = (isAuthenticated) => isAuthenticated && !holdNav.current;

  const run = useCallback(
    async (payload) => {
      holdNav.current = true;
      setServerError('');
      setPhase('loading');
      try {
        await action(payload);
        setPhase('success');
        await wait(SUCCESS_HOLD_MS);
        holdNav.current = false;
        setTick((n) => n + 1);
      } catch (err) {
        holdNav.current = false;
        setPhase('idle');
        setShake(true);
        setServerError(err.message || 'Something went wrong');
        window.setTimeout(() => setShake(false), 320);
      }
    },
    [action]
  );

  return { phase, shake, serverError, setServerError, run, shouldRedirect };
}
