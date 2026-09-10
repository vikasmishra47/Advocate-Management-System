import { useCallback, useState } from 'react';

export function useModal(initial = false) {
  const [isOpen, setIsOpen] = useState(initial);
  const [payload, setPayload] = useState(null);

  const open = useCallback((value) => {
    setPayload(value ?? null);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setPayload(null);
  }, []);

  return { isOpen, payload, open, close, setPayload };
}
