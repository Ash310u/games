import { useCallback, useEffect, useRef } from 'react';

/** setTimeout helper that clears everything on unmount (or on demand). */
export default function useTimers() {
  const ids = useRef([]);
  const clear = useCallback(() => { ids.current.forEach(clearTimeout); ids.current = []; }, []);
  const later = useCallback((fn, ms) => { ids.current.push(setTimeout(fn, ms)); }, []);
  useEffect(() => clear, [clear]);
  return { later, clear };
}
