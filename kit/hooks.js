import { useCallback, useEffect, useRef, useState } from 'react';

/** Best score per game, stored in localStorage. record() returns true on a new best. */
export function useBest(key, { lowerIsBetter = false } = {}) {
  const storageKey = `games_best_${key}`;
  const [best, setBest] = useState(() => {
    const v = localStorage.getItem(storageKey);
    return v === null ? null : Number(v);
  });
  const record = useCallback((score) => {
    const prev = localStorage.getItem(storageKey);
    const p = prev === null ? null : Number(prev);
    const better = p === null || (lowerIsBetter ? score < p : score > p);
    if (better) { localStorage.setItem(storageKey, String(score)); setBest(score); }
    return better;
  }, [storageKey, lowerIsBetter]);
  return [best, record];
}

/** requestAnimationFrame loop; cb(dtSeconds, now). Runs while `active` is true. */
export function useRaf(cb, active = true) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!active) return undefined;
    let raf, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ref.current(dt, now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

/**
 * Single-answer text input driven by GameShell's onKey.
 * handleKey(e) returns true when it used the key.
 */
export function useTextInput({ onSubmit, onChange, maxLength = 24, allow = /^[a-z]$/i, submitKeys = ['Enter', ' '], lowercase = true } = {}) {
  const [value, setValueState] = useState('');
  const ref = useRef('');
  const cbs = useRef({ onSubmit, onChange });
  cbs.current = { onSubmit, onChange };
  const setValue = useCallback((v) => { ref.current = v; setValueState(v); cbs.current.onChange?.(v); }, []);
  const clear = useCallback(() => setValue(''), [setValue]);
  const handleKey = useCallback((e) => {
    if (e.metaKey || e.altKey) return false;
    if (e.ctrlKey && e.key === 'Backspace') { e.preventDefault(); setValue(''); return true; }
    if (e.ctrlKey) return false;
    if (submitKeys.includes(e.key)) {
      e.preventDefault();
      if (ref.current) cbs.current.onSubmit?.(ref.current);
      return true;
    }
    if (e.key === 'Backspace') { e.preventDefault(); setValue(ref.current.slice(0, -1)); return true; }
    if (e.key.length === 1 && allow.test(e.key)) {
      e.preventDefault();
      if (ref.current.length >= maxLength) return true;
      setValue(ref.current + (lowercase ? e.key.toLowerCase() : e.key));
      return true;
    }
    return false;
  }, [allow, lowercase, maxLength, setValue, submitKeys]);
  return { value, setValue, clear, handleKey };
}

export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (arr) => arr[rand(arr.length)];
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
