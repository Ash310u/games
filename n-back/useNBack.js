import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, tone, useBest } from '../kit/index.js';
import {
  DOWN_BELOW, STIM_MS, TRIAL_MS, WINDOW_MS, genBlock, loadHistory, matchKey, nextN, saveHistory, scoreBlock, streamsFor,
} from './logic.js';

const EMPTY_FB = { pos: null, letter: null }; // null | 'hit' | 'fa' | 'miss'

const INITIAL = {
  phase: 'idle', // idle | ready | play | block | over
  startN: 2,
  mode: 'dual',
  n: 2,
  block: 0,
  trials: [],
  idx: -1,
  showing: false,
  fb: EMPTY_FB,
  pressed: { pos: 0, letter: 0 }, // bump counters so keycaps re-animate
  marks: [], // per trial: 'hit' | 'bad' | 'ok'
  tally: { good: 0, bad: 0 },
  result: null, // last block's score + next N
  session: [], // [{ n, accuracy, next }]
  newBest: false,
};

/**
 * Game state machine. State lives in a ref (timers always see the latest) and
 * is mirrored into React state for rendering. Only a few updates per trial.
 */
export default function useNBack() {
  const [state, setState] = useState(INITIAL);
  const ref = useRef(INITIAL);
  const responses = useRef([]);
  const accepting = useRef(false);
  const timers = useRef([]);
  const [history, setHistory] = useState(loadHistory);
  const [bestSingle, recordSingle] = useBest('n-back-single');
  const [bestDual, recordDual] = useBest('n-back-dual');

  const update = useCallback((patch) => {
    ref.current = { ...ref.current, ...(typeof patch === 'function' ? patch(ref.current) : patch) };
    setState(ref.current);
  }, []);
  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const clearTimers = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const finishBlock = useCallback(() => {
    const s = ref.current;
    const score = scoreBlock(s.trials, responses.current, s.mode);
    const next = nextN(s.n, score.accuracy);
    const result = { ...score, n: s.n, next };
    // Best N = highest N you held (did not drop a level from).
    let newBest = s.newBest;
    if (score.accuracy >= DOWN_BELOW) newBest = (s.mode === 'dual' ? recordDual : recordSingle)(s.n) || newBest;
    setHistory((h) => saveHistory([...h, { t: Date.now(), n: s.n, acc: Math.round(score.accuracy * 100), mode: s.mode }]));
    if (next > s.n) sfx.win(); else if (next < s.n) sfx.lose(); else sfx.ok();
    update({ phase: 'block', result, newBest, showing: false, idx: -1, fb: EMPTY_FB, session: [...s.session, { n: s.n, accuracy: score.accuracy, next }] });
  }, [recordDual, recordSingle, update]);

  const runTrial = useCallback((i) => {
    const { trials, mode } = ref.current;
    const t = trials[i];
    accepting.current = true;
    update({ idx: i, showing: true, fb: EMPTY_FB });
    tone(mode === 'dual' ? 300 + t.letter.charCodeAt(0) * 3 : 520, 0.09, 'sine', 0.035);
    later(() => update({ showing: false }), STIM_MS);
    later(() => {
      accepting.current = false;
      const s = ref.current;
      const said = responses.current[i];
      const fb = { ...s.fb };
      let missed = false;
      for (const st of streamsFor(s.mode)) if (t[matchKey(st)] && !said[st]) { fb[st] = 'miss'; missed = true; }
      if (missed) tone(240, 0.12, 'triangle', 0.04);
      const vals = Object.values(fb);
      const mark = vals.some((v) => v === 'miss' || v === 'fa') ? 'bad' : vals.includes('hit') ? 'hit' : 'ok';
      const marks = [...s.marks]; marks[i] = mark;
      update({ fb, marks, tally: { ...s.tally, bad: s.tally.bad + (missed ? Object.values(fb).filter((v) => v === 'miss').length : 0) } });
    }, WINDOW_MS);
    later(() => (i + 1 < trials.length ? runTrial(i + 1) : finishBlock()), TRIAL_MS);
  }, [finishBlock, later, update]);

  const startBlock = useCallback((n, block) => {
    clearTimers();
    const trials = genBlock(n);
    responses.current = trials.map(() => ({ pos: false, letter: false }));
    accepting.current = false;
    update({ phase: 'ready', n, block, trials, idx: -1, showing: false, fb: EMPTY_FB, marks: [], tally: { good: 0, bad: 0 }, result: null });
    later(() => update({ phase: 'play' }), 1500);
    later(() => runTrial(0), 1900);
  }, [clearTimers, later, runTrial, update]);

  /** New session from the start screen (or a replay with the same settings). */
  const start = useCallback(() => {
    const { startN } = ref.current;
    update({ session: [], newBest: false });
    startBlock(startN, 1);
  }, [startBlock, update]);

  const continueSession = useCallback(() => {
    const s = ref.current;
    if (s.phase !== 'block' || !s.result) return;
    startBlock(s.result.next, s.block + 1);
  }, [startBlock]);

  const endSession = useCallback(() => {
    clearTimers();
    accepting.current = false;
    update({ phase: 'over', showing: false, idx: -1 });
  }, [clearTimers, update]);

  const toSettings = useCallback(() => { clearTimers(); update({ phase: 'idle' }); }, [clearTimers, update]);

  const configure = useCallback((patch) => {
    if (ref.current.phase !== 'idle') return;
    update(patch);
  }, [update]);

  /** A player answer for one stream ('pos' | 'letter') on the current trial. */
  const press = useCallback((stream) => {
    const s = ref.current;
    if (s.phase !== 'play') return;
    if (stream === 'letter' && s.mode !== 'dual') return;
    update({ pressed: { ...s.pressed, [stream]: s.pressed[stream] + 1 } });
    const i = s.idx;
    if (!accepting.current || i < 0 || responses.current[i][stream]) return;
    responses.current[i][stream] = true;
    const hit = s.trials[i][matchKey(stream)];
    if (hit) sfx.ok(); else sfx.bad();
    update({
      fb: { ...s.fb, [stream]: hit ? 'hit' : 'fa' },
      tally: hit ? { ...s.tally, good: s.tally.good + 1 } : { ...s.tally, bad: s.tally.bad + 1 },
    });
  }, [update]);

  return { state, history, best: state.mode === 'dual' ? bestDual : bestSingle, start, continueSession, endSession, toSettings, configure, press };
}
