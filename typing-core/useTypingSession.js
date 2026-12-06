import { useCallback, useEffect, useReducer, useRef } from 'react';
import { genWords } from './words.js';
import { charBreakdown, liveStats } from './stats.js';

/*
  Game-agnostic typing session (monkeytype-style word stream).

  The session owns words, input, history, keystroke counts, timing, per-second
  samples and the final results. Games plug in through callbacks:

    initState()                      extra fields merged into each fresh state
    onRestart(st)                    a new run was created
    onStart(st)                      first keystroke of a run
    onChar(st, ok)                   a letter was typed (ok = matched the word)
    onWord(st, { index, word, input, ok })   a word was submitted with space
    onTick(st, { now, dt, secs })    every animation frame (any status)
    onFinish(st, reason, base)       run ended; return extra result fields

  Keys: letters type, space submits, backspace / ctrl+backspace delete,
  tab restarts, esc or shift+enter stops a run, enter starts the next run.
*/

function freshState(opt) {
  return {
    words: (opt.generate ?? ((n) => genWords(opt.list, n)))(150),
    wi: 0, input: '', history: [], first: 0,
    status: 'idle', reason: '', start: 0, end: 0, lastT: 0,
    correctKeys: 0, wrongKeys: 0,
    samples: [], lastSec: 0, lastWrong: 0,
    results: null,
    ...(opt.initState?.() ?? {}),
  };
}

export function useTypingSession(options) {
  const opt = useRef(options);
  opt.current = options;
  const ref = useRef(null);
  if (!ref.current) ref.current = freshState(options);
  const [, bump] = useReducer((x) => x + 1, 0);

  const restart = useCallback(() => {
    ref.current = freshState(opt.current);
    opt.current.onRestart?.(ref.current);
    bump();
  }, []);

  const finish = useCallback((reason) => {
    const st = ref.current;
    if (st.status !== 'running') return;
    const now = performance.now();
    st.status = 'done'; st.reason = reason; st.end = now;
    const base = { ...liveStats(st, now), chars: charBreakdown(st), samples: st.samples, reason };
    st.results = { ...base, ...(opt.current.onFinish?.(st, reason, base) ?? {}) };
    bump();
  }, []);

  const submit = useCallback(() => {
    const st = ref.current;
    const word = st.words[st.wi], input = st.input, ok = input === word;
    if (ok) st.correctKeys++; else st.wrongKeys++;   // the space keystroke
    st.history[st.wi] = input;
    const index = st.wi;
    st.wi++; st.input = '';
    if (st.wi - st.first > 40) st.first = st.wi - 12; // trim what the UI renders
    if (st.words.length - st.wi < 60) {
      const gen = opt.current.generate ?? ((n, prev) => genWords(opt.current.list, n, prev));
      st.words.push(...gen(80, st.words[st.words.length - 1]));
    }
    opt.current.onWord?.(st, { index, word, input, ok });
  }, []);

  const onKey = useCallback((e) => {
    const st = ref.current;
    if (e.key === 'Tab') { e.preventDefault(); restart(); return; }
    if (e.key === 'Enter' && e.shiftKey && st.status === 'running') { e.preventDefault(); finish('stopped'); return; }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (st.status === 'running') finish('stopped'); else restart();
      return;
    }
    if (st.status === 'done') {
      if (e.key === 'Enter') { e.preventDefault(); restart(); }
      return;
    }
    if (e.metaKey || e.altKey) return;
    if (e.ctrlKey) {
      if (e.key === 'Backspace') { e.preventDefault(); st.input = ''; bump(); }
      return;
    }
    if (e.key === 'Backspace') { e.preventDefault(); st.input = st.input.slice(0, -1); bump(); return; }
    if (e.key === ' ') {
      e.preventDefault();
      if (st.status === 'running' && st.input) { submit(); bump(); }
      return;
    }
    if (e.key.length !== 1) return;
    e.preventDefault();
    if (st.status === 'idle') {
      st.status = 'running'; st.start = performance.now(); st.lastT = st.start;
      opt.current.onStart?.(st);
    }
    const w = st.words[st.wi];
    if (st.input.length >= w.length + 8) return;
    const ok = e.key === w[st.input.length];
    if (ok) st.correctKeys++; else st.wrongKeys++;
    st.input += e.key;
    opt.current.onChar?.(st, ok);
    bump();
  }, [finish, restart, submit]);

  // frame clock: game tick, per-second samples, throttled re-render
  useEffect(() => {
    let raf, lastBump = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const st = ref.current;
      let dt = 0, secs = 0;
      if (st.status === 'running') {
        dt = (now - st.lastT) / 1000; st.lastT = now;
        secs = (now - st.start) / 1000;
      }
      opt.current.onTick?.(st, { now, dt, secs });
      if (st.status !== 'running') return;
      const whole = Math.floor(secs);
      if (whole > st.lastSec) {
        const s = liveStats(st, now);
        st.samples.push({ s: whole, wpm: s.wpm, raw: s.raw, err: st.wrongKeys - st.lastWrong });
        st.lastWrong = st.wrongKeys; st.lastSec = whole;
      }
      if (now - lastBump > 100) { lastBump = now; bump(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return { st: ref.current, ref, onKey, restart, finish, bump };
}
