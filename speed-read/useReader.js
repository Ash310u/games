import { useCallback, useEffect, useRef, useState } from 'react';
import { CEIL_EVERY, ceilingWpm, chunkOf, clampWpm, STEP_WPM, wordFactor } from './logic.js';
import { sfx, tone } from '../kit/index.js';

const COUNT_MS = 420;
const REWIND = 5;

/** Word range [start, end) shown at position i. */
const span = (s, i) => {
  if (s.style !== 'chunks') return [i, i + 1];
  const c = chunkOf(s.chunkStarts, i);
  return [s.chunkStarts[c], s.chunkStarts[c + 1] ?? s.words.length];
};

/**
 * Drives one reading session with a setTimeout chain.
 * session: { words, chunkStarts?, style, startWpm }
 * Returns live state plus controls; calls onFinish(result) at the end.
 */
export default function useReader(session, onFinish) {
  const [pos, setPos] = useState(0);
  const [wpm, setWpm] = useState(session?.startWpm ?? 300);
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(3); // countdown before the first word; 0 = running
  const r = useRef(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  const ceiling = session?.style === 'ceiling';

  const finish = useCallback((extra = {}) => {
    const st = r.current;
    if (!st || st.done) return;
    st.done = true;
    clearTimeout(st.timer);
    if (!st.paused) st.activeMs += performance.now() - st.since;
    const shown = Math.max(1, st.shown);
    finishRef.current?.({
      avgWpm: Math.round(st.wpmSum / shown),
      pos: st.pos,
      activeMs: st.activeMs,
      marks: { paused: [...st.pausedAt], rewound: [...st.rewound], slowed: [...st.slowed] },
      ...extra,
    });
  }, []);

  const schedule = useCallback(() => {
    const st = r.current;
    if (!st || st.done || st.paused || st.count > 0) return;
    clearTimeout(st.timer);
    const s = st.session;
    const [a, b] = span(s, st.pos);
    const w = s.style === 'ceiling' ? ceilingWpm(a) : st.wpm;
    const base = 60000 / w;
    let delay = 0;
    for (let k = a; k < b; k++) delay += base * wordFactor(s.words[k]);
    // chunks: punctuation bonuses add up, soften them a little
    if (b - a > 1) delay = base * (b - a) + (delay - base * (b - a)) * 0.6;
    st.timer = setTimeout(() => {
      st.shown += b - a;
      st.wpmSum += w * (b - a);
      if (b >= s.words.length) { finish({ completed: true, ceiling: s.style === 'ceiling' ? w : null }); return; }
      st.pos = b;
      setPos(b);
      if (s.style === 'ceiling') {
        const nw = ceilingWpm(b);
        if (nw !== st.wpm) { st.wpm = nw; setWpm(nw); if (b % CEIL_EVERY === 0) tone(880, 0.05, 'sine', 0.05); }
      }
      schedule();
    }, delay);
  }, [finish]);

  // (Re)start whenever a new session arrives.
  useEffect(() => {
    if (!session) return undefined;
    const startWpm = session.style === 'ceiling' ? ceilingWpm(0) : session.startWpm;
    r.current = {
      session, pos: 0, wpm: startWpm, paused: false, count: 3, done: false, timer: 0,
      shown: 0, wpmSum: 0, activeMs: 0, since: 0,
      pausedAt: new Set(), rewound: new Set(), slowed: new Set(),
    };
    setPos(0); setWpm(startWpm); setPaused(false); setCount(3);
    let c = 3;
    const st = r.current;
    const tick = () => {
      c--;
      st.count = c;
      setCount(c);
      if (c > 0) { tone(520, 0.05, 'sine', 0.05); st.timer = setTimeout(tick, COUNT_MS); }
      else { tone(780, 0.08, 'sine', 0.06); st.since = performance.now(); schedule(); }
    };
    tone(520, 0.05, 'sine', 0.05);
    st.timer = setTimeout(tick, COUNT_MS);
    return () => { st.done = true; clearTimeout(st.timer); };
  }, [session, schedule]);

  const togglePause = useCallback(() => {
    const st = r.current;
    if (!st || st.done || st.count > 0) return;
    st.paused = !st.paused;
    setPaused(st.paused);
    if (st.paused) {
      clearTimeout(st.timer);
      st.activeMs += performance.now() - st.since;
      st.pausedAt.add(st.pos);
      sfx.tick();
    } else {
      st.since = performance.now();
      sfx.step();
      schedule();
    }
  }, [schedule]);

  const rewind = useCallback(() => {
    const st = r.current;
    if (!st || st.done || st.count > 0) return;
    const s = st.session;
    let to = Math.max(0, st.pos - REWIND);
    if (s.style === 'chunks') to = s.chunkStarts[chunkOf(s.chunkStarts, to)];
    for (let k = to; k <= st.pos; k++) st.rewound.add(k);
    st.pos = to;
    setPos(to);
    if (s.style === 'ceiling') { st.wpm = ceilingWpm(to); setWpm(st.wpm); }
    sfx.pop();
    schedule();
  }, [schedule]);

  const changeSpeed = useCallback((dir) => {
    const st = r.current;
    if (!st || st.done || st.session.style === 'ceiling') return;
    const nw = clampWpm(st.wpm + dir * STEP_WPM);
    if (nw === st.wpm) return;
    if (dir < 0) st.slowed.add(st.pos);
    st.wpm = nw;
    setWpm(nw);
    tone(dir > 0 ? 660 : 440, 0.05, 'triangle', 0.05);
  }, []);

  /** Ceiling finder: player says "too fast". */
  const markCeiling = useCallback(() => {
    const st = r.current;
    if (!st || st.done || st.count > 0) return;
    finish({ completed: false, ceiling: ceilingWpm(st.pos) });
  }, [finish]);

  return { pos, wpm, paused, count, ceiling, togglePause, rewind, changeSpeed, markCeiling };
}
