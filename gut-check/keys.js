import { useEffect, useRef } from 'react';

// One key stream for the whole game: the page shell feeds it, screens listen.
const subs = new Set();
export const emitKey = (e) => { for (const fn of [...subs]) fn(e); };

/** Listen to key presses while `active`. The newest handler is always used. */
export function useKey(fn, active = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return undefined;
    const h = (e) => ref.current(e);
    subs.add(h);
    return () => subs.delete(h);
  }, [active]);
}

export const isGo = (e) => e.key === 'Enter' || e.key === ' ';
