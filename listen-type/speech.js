import { useCallback, useEffect, useRef, useState } from 'react';

export const RATES = [
  { id: 'slow', label: 'slow', rate: 0.78, flash: 1.4 },
  { id: 'normal', label: 'normal', rate: 1, flash: 1 },
  { id: 'fast', label: 'fast', rate: 1.3, flash: 0.72 },
];

const synth = () => (typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null);

/** Best English voice: local before network, en-US/GB before other English, known good names first. */
export function pickVoice(voices) {
  const en = voices.filter((v) => /^en([-_]|$)/i.test(v.lang || ''));
  if (!en.length) return null;
  const score = (v) =>
    (v.localService ? 4 : 0)
    + (/^en[-_](US|GB)$/i.test(v.lang) ? 2 : 0)
    + (/samantha|daniel|karen|google|natural|neural|aria|jenny|libby|serena/i.test(v.name) ? 1 : 0)
    + (v.default ? 0.5 : 0);
  return [...en].sort((a, b) => score(b) - score(a))[0];
}

/**
 * Wraps window.speechSynthesis. `ready` is true once an English voice exists.
 * speak(text, rate) calls onDone when finished (with a timeout fallback,
 * because Chrome sometimes never fires `end`).
 */
export function useSpeech() {
  const [voice, setVoice] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const fallback = useRef(0);
  const run = useRef(0);

  useEffect(() => {
    const s = synth();
    if (!s) return undefined;
    const load = () => setVoice(pickVoice(s.getVoices?.() || []));
    load();
    s.addEventListener?.('voiceschanged', load);
    return () => {
      s.removeEventListener?.('voiceschanged', load);
      s.cancel?.();
      clearTimeout(fallback.current);
    };
  }, []);

  const stop = useCallback(() => {
    run.current++;
    clearTimeout(fallback.current);
    synth()?.cancel?.();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text, rate = 1, onDone) => {
    const s = synth();
    if (!s || !voice) return false;
    stop();
    const id = ++run.current;
    const done = () => {
      if (id !== run.current) return;
      run.current++;
      clearTimeout(fallback.current);
      setSpeaking(false);
      onDone?.();
    };
    const u = new window.SpeechSynthesisUtterance(text);
    try { u.voice = voice; } catch { /* non-native voice object */ }
    u.lang = voice.lang || 'en-US';
    u.rate = rate;
    u.onend = done;
    u.onerror = done;
    setSpeaking(true);
    s.speak(u);
    // ~13 chars per second at rate 1, plus slack.
    fallback.current = setTimeout(done, 2500 + (text.length / (13 * rate)) * 1000 * 1.6);
    return true;
  }, [voice, stop]);

  return { ready: !!voice, voiceName: voice?.name ?? null, available: !!synth(), speaking, speak, stop };
}
