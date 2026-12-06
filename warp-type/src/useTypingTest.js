import { useCallback, useEffect, useReducer, useRef } from 'react';
import { genWords } from './words.js';
import { sfx } from './sound.js';

// Warp mode: survive each checkpoint and the run extends to the next one.
export const STAGES = [10, 15, 20, 30, 60, 120];
// Minimum pace (words / minute) per stage in warp mode. Slower than this and
// the incoming obstacle reaches the ship before you finish the word.
const PACE = [12, 16, 20, 25, 30, 35];

function fresh(cfg) {
  return {
    words: genWords(cfg.list, 150),
    wi: 0, input: '', history: [], first: 0,
    status: 'idle', reason: '', start: 0, end: 0,
    correctKeys: 0, wrongKeys: 0,
    shields: cfg.shields || Infinity, combo: 0, maxCombo: 0, score: 0,
    stage: 0, pace: -1.5, lastT: 0, consumed: new Set(),
    samples: [], lastSec: 0, lastWrong: 0, hits: 0,
    results: null,
  };
}

export function liveStats(st, now) {
  const end = st.status === 'done' ? st.end : now;
  const secs = st.status === 'idle' ? 0 : Math.max(0.001, (end - st.start) / 1000);
  let correct = 0, raw = 0;
  for (let i = 0; i < st.history.length; i++) {
    const w = st.words[i], inp = st.history[i];
    raw += inp.length + 1;
    if (inp === w) correct += w.length + 1;
  }
  const w = st.words[st.wi] || '';
  let p = 0;
  while (p < st.input.length && st.input[p] === w[p]) p++;
  if (p === st.input.length) correct += p;
  raw += st.input.length;
  const mins = secs / 60;
  const keys = st.correctKeys + st.wrongKeys;
  return {
    secs,
    wpm: secs < 1 ? 0 : correct / 5 / mins,
    raw: secs < 1 ? 0 : raw / 5 / mins,
    acc: keys ? (100 * st.correctKeys) / keys : 100,
  };
}

function charBreakdown(st) {
  const r = { correct: 0, incorrect: 0, extra: 0, missed: 0 };
  const all = [...st.history, st.input];
  all.forEach((inp, i) => {
    const w = st.words[i];
    if (i === all.length - 1 && !inp) return;
    const n = Math.max(w.length, inp.length);
    for (let j = 0; j < n; j++) {
      if (j >= w.length) r.extra++;
      else if (j >= inp.length) { if (i < all.length - 1) r.missed++; }
      else if (inp[j] === w[j]) r.correct++;
      else r.incorrect++;
    }
  });
  return r;
}

export function useTypingTest(cfg, engineRef) {
  const ref = useRef(null);
  if (!ref.current) ref.current = fresh(cfg);
  const [, bump] = useReducer((x) => x + 1, 0);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const eng = () => engineRef.current;

  const syncHud = useCallback(() => {
    const st = ref.current, c = cfgRef.current;
    eng()?.setHud({ shields: st.shields, maxShields: c.shields || Infinity, score: st.score, combo: st.combo });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const restart = useCallback(() => {
    ref.current = fresh(cfgRef.current);
    eng()?.reset();
    syncHud();
    bump();
  }, [syncHud]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = useCallback((reason) => {
    const st = ref.current;
    if (st.status !== 'running') return;
    const now = performance.now();
    st.status = 'done'; st.reason = reason; st.end = now;
    const s = liveStats(st, now);
    const c = cfgRef.current;
    const key = `warptype_best_${c.mode === 'warp' ? 'warp' : 'time' + c.time}`;
    const prevBest = +(localStorage.getItem(key) || 0);
    const best = Math.max(prevBest, Math.round(s.wpm));
    localStorage.setItem(key, best);
    st.results = {
      ...s, chars: charBreakdown(st), reason, score: st.score | 0, maxCombo: st.maxCombo,
      stage: st.stage, samples: st.samples, best, newBest: Math.round(s.wpm) > prevBest && s.wpm > 0,
      mode: c.mode, time: c.time, hits: st.hits,
    };
    eng()?.finish(reason);
    if (reason === 'destroyed') sfx.boom();
    bump();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const damage = useCallback(() => {
    const st = ref.current;
    st.combo = 0; st.hits++;
    sfx.hit();
    if (Number.isFinite(st.shields)) {
      st.shields--;
      if (st.shields <= 0) { syncHud(); finish('destroyed'); return; }
    }
    syncHud();
  }, [finish, syncHud]);

  const submit = useCallback(() => {
    const st = ref.current;
    const w = st.words[st.wi], inp = st.input, ok = inp === w;
    if (ok) st.correctKeys++; else st.wrongKeys++;
    st.history[st.wi] = inp;
    const k = st.wi;
    st.wi++; st.input = '';
    if (st.wi - st.first > 40) st.first = st.wi - 12; // trim the rendered tape
    if (st.words.length - st.wi < 60) st.words.push(...genWords(cfgRef.current.list, 80, st.words[st.words.length - 1]));
    if (ok) {
      st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo);
      st.score += w.length * 10 + st.combo * 2;
      const laser = st.combo % 5 === 0;
      eng()?.resolve(k, laser ? 'laser' : 'dodge');
      if (laser) sfx.laser(); else sfx.dodge();
      syncHud();
    } else {
      eng()?.resolve(k, 'hit');
      damage();
    }
  }, [damage, syncHud]); // eslint-disable-line react-hooks/exhaustive-deps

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
      eng()?.start();
    }
    const w = st.words[st.wi];
    if (st.input.length >= w.length + 8) return;
    if (e.key === w[st.input.length]) { st.correctKeys++; sfx.key(); } else { st.wrongKeys++; sfx.wrong(); }
    st.input += e.key;
    bump();
  }, [finish, restart, submit]);

  // clock: timer, checkpoints, pace pressure, per-second samples, game track
  useEffect(() => {
    let raf, lastBump = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const st = ref.current, c = cfgRef.current, e = eng();
      const w = st.words[st.wi] || 'x';
      const frac = Math.min(st.input.length, w.length) / w.length * 0.85;
      const progress = st.wi + frac;

      if (st.status === 'running') {
        const dt = (now - st.lastT) / 1000; st.lastT = now;
        const secs = (now - st.start) / 1000;

        if (c.mode === 'warp') {
          st.pace = Math.max(st.pace, st.wi - 1); // at most one word of buffer
          st.pace += dt * PACE[Math.min(st.stage, PACE.length - 1)] / 60;
          // too slow: the next unresolved obstacle reached the ship before its word was typed
          let j = st.wi;
          while (st.consumed.has(j)) j++;
          if (st.pace >= j + 1) {
            st.consumed.add(j);
            e?.resolve(j, 'hit');
            damage();
          }
          if (st.status === 'running' && secs >= STAGES[st.stage]) {
            st.stage++;
            st.score += 100 * st.stage;
            sfx.stage();
            if (st.stage >= STAGES.length) { finish('complete'); }
            else { e?.checkpoint(`CHECKPOINT ${STAGES[st.stage - 1]}S`); syncHud(); }
          }
        } else if (secs >= c.time) {
          finish('time');
        }

        const whole = Math.floor(secs);
        if (st.status === 'running' && whole > st.lastSec) {
          const s = liveStats(st, now);
          st.samples.push({ s: whole, wpm: s.wpm, raw: s.raw, err: st.wrongKeys - st.lastWrong });
          st.lastWrong = st.wrongKeys; st.lastSec = whole;
        }
        if (now - lastBump > 100) { lastBump = now; bump(); }
      }
      if (e) {
        e.setTrack(Math.max(progress, st.status === 'running' && c.mode === 'warp' ? st.pace : 0));
        e.setWpm(st.status === 'running' ? liveStats(st, now).wpm : 0);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [damage, finish, syncHud]); // eslint-disable-line react-hooks/exhaustive-deps

  return { st: ref.current, ref, onKey, restart, finish, bump, syncHud };
}
