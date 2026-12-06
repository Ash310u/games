import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, tone, useBest } from '../kit/index.js';
import {
  MAX_SPAN, MIN_SPAN, MISSES_TO_DROP, MISSES_TO_END, SEQ_ON_MS, SEQ_STEP_MS, START_SPAN,
  compare, expectedFor, loadHistory, loadSettings, makeSequence, pushHistory, saveSettings, showDuration,
} from './logic.js';

const READY_MS = 650;

const SESSION = {
  phase: 'idle', // idle | ready | show | input | result | over
  span: START_SPAN,
  seq: [],
  showIdx: -1, // sequential presentation: item on screen (-1 = gap)
  typed: '',
  result: null, // { ok, marks, typed, expected, dropTo, ending }
  streak: 0,
  bestStreak: 0,
  misses: 0, // misses in a row
  maxSpan: 0, // longest span recalled correctly this session
  rounds: 0,
  correct: 0,
  newBest: false,
};

/** Game state machine. Lives in a ref so timers always see the latest values. */
export default function useNumberRecall() {
  const bests = {
    fwd: useBest('number-recall-fwd'),
    bwd: useBest('number-recall-bwd'),
    letters: useBest('number-recall-letters'),
    mixed: useBest('number-recall-mixed'),
  };
  const bestsRef = useRef(bests);
  bestsRef.current = bests;

  const [settings, setSettingsState] = useState(loadSettings);
  const [history, setHistory] = useState(loadHistory);
  const [state, setState] = useState(() => ({ ...SESSION, ...settings }));
  const ref = useRef(state);
  const timers = useRef([]);

  const update = useCallback((patch) => {
    ref.current = { ...ref.current, ...patch };
    setState(ref.current);
  }, []);
  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const clearTimers = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const setSettings = useCallback((patch) => {
    const s = ref.current;
    if (s.phase !== 'idle' && s.phase !== 'over') return;
    const next = { mode: s.mode, present: s.present, ...patch };
    saveSettings(next);
    setSettingsState(next);
    update(next);
  }, [update]);

  /** Show a fresh sequence at the current span, then hand over to input. */
  const beginRound = useCallback(() => {
    clearTimers();
    const { mode, present, span } = ref.current;
    const seq = makeSequence(mode, span);
    update({ phase: 'ready', seq, typed: '', result: null, showIdx: -1 });

    if (present === 'all') {
      later(() => { update({ phase: 'show' }); tone(520, 0.08, 'sine', 0.04); }, READY_MS);
      later(() => update({ phase: 'input' }), READY_MS + showDuration(span));
      return;
    }
    let t = READY_MS;
    later(() => update({ phase: 'show' }), t);
    seq.forEach((_, i) => {
      later(() => { update({ showIdx: i }); sfx.light(i); }, t);
      later(() => update({ showIdx: -1 }), t + SEQ_ON_MS);
      t += SEQ_STEP_MS;
    });
    later(() => update({ phase: 'input' }), t - (SEQ_STEP_MS - SEQ_ON_MS));
  }, [clearTimers, later, update]);

  const start = useCallback(() => {
    clearTimers();
    const { mode, present } = ref.current;
    ref.current = { ...SESSION, mode, present };
    beginRound();
  }, [beginRound, clearTimers]);

  const finish = useCallback(() => {
    clearTimers();
    const s = ref.current;
    if (s.phase === 'idle' || s.phase === 'over') return;
    const [, record] = bestsRef.current[s.mode];
    const newBest = s.maxSpan > 0 && record(s.maxSpan);
    if (s.rounds > 0) setHistory(pushHistory({ t: Date.now(), mode: s.mode, present: s.present, max: s.maxSpan }));
    update({ phase: 'over', newBest, showIdx: -1 });
    if (newBest) sfx.win(); else sfx.lose();
  }, [clearTimers, update]);

  const submit = useCallback((typedStr) => {
    const s = ref.current;
    if (s.phase !== 'input') return;
    clearTimers();
    const typed = typedStr.split('');
    const expected = expectedFor(s.mode, s.seq);
    const marks = compare(expected, typed);
    const ok = marks.every((m) => m === 'ok') && typed.length === expected.length;
    const rounds = s.rounds + 1;

    if (ok) {
      sfx.ok();
      const streak = s.streak + 1;
      update({
        phase: 'result', typed: typedStr, rounds, correct: s.correct + 1, streak, bestStreak: Math.max(s.bestStreak, streak),
        misses: 0, maxSpan: Math.max(s.maxSpan, s.span), result: { ok, marks, typed, expected },
      });
      later(() => { update({ span: Math.min(MAX_SPAN, ref.current.span + 1) }); beginRound(); }, 950);
      return;
    }

    sfx.bad();
    const misses = s.misses + 1;
    const ending = misses >= MISSES_TO_END;
    const dropTo = !ending && misses === MISSES_TO_DROP ? Math.max(MIN_SPAN, s.span - 1) : null;
    update({ phase: 'result', typed: typedStr, rounds, streak: 0, misses, result: { ok, marks, typed, expected, dropTo, ending } });
    if (ending) later(finish, 2600);
  }, [beginRound, clearTimers, finish, later, update]);

  /** After a miss: Enter moves on (with the span drop, if any). */
  const next = useCallback(() => {
    const s = ref.current;
    if (s.phase !== 'result' || s.result?.ok) return;
    if (s.result.ending) { finish(); return; }
    if (s.result.dropTo != null) update({ span: s.result.dropTo });
    beginRound();
  }, [beginRound, finish, update]);

  const setTyped = useCallback((typed) => update({ typed }), [update]);

  const [best] = bests[state.mode];
  return { state, best, bests, history, start, finish, submit, next, setTyped, setSettings };
}
