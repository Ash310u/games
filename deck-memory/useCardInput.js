import { useCallback, useRef, useState } from 'react';
import { sfx } from '../kit/index.js';
import { rankFromKey, suitFromKey } from './cards.js';

/**
 * Two-key card entry: a rank key (A 2-9 T/0 J Q K) then a suit key (S H D C).
 * handleKey(e) returns true when it used the key. Backspace cancels a pending rank.
 */
export default function useCardInput(onCard) {
  const [pending, setPendingState] = useState(null);
  const ref = useRef(null);
  const cb = useRef(onCard);
  cb.current = onCard;
  const setPending = useCallback((v) => { ref.current = v; setPendingState(v); }, []);

  const handleKey = useCallback((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.key === 'Backspace') {
      if (!ref.current) return false;
      e.preventDefault(); setPending(null); return true;
    }
    if (e.key.length !== 1) return false;
    const suit = suitFromKey(e.key);
    if (suit) {
      e.preventDefault();
      if (ref.current) { const id = ref.current + suit; setPending(null); cb.current(id); }
      return true;
    }
    const rank = rankFromKey(e.key);
    if (rank) { e.preventDefault(); setPending(rank); sfx.tick(); return true; }
    return false;
  }, [setPending]);

  return { pending, handleKey, reset: useCallback(() => setPending(null), [setPending]) };
}
