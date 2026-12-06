import { useCallback, useEffect, useRef, useState } from 'react';
import { useBest, useRaf, useTextInput, sfx, tone } from '../kit/index.js';
import { ALL_TABLES, SETS, SET_BY_ID, nextFact, needScore, factLabel } from './facts.js';
import { loadStats, saveStats, recordFact, loadHistory, pushHistory, loadPrefs, savePrefs } from './store.js';

export const SPRINT_S = 60;
const WRONG_MS = 1300;
const RECENT = 4;

const FRESH = { phase: 'idle', fact: null, id: 0, score: 0, attempts: 0, streak: 0, bestStreak: 0, log: [], last: null };

function initialPrefs() {
  const p = loadPrefs();
  return {
    setId: SET_BY_ID[p.setId] ? p.setId : 'times',
    format: p.format === 'endless' ? 'endless' : 'sprint',
    tables: Array.isArray(p.tables) && p.tables.length ? p.tables.filter((t) => ALL_TABLES.includes(t)) : ALL_TABLES,
  };
}

/** Facts of a set ranked by how much they slow the player down. */
function slowFacts(stats, setId, seen) {
  return Object.entries(stats)
    .filter(([, s]) => (setId === 'mix' || s.s === setId) && s.n > 0)
    .map(([key, s]) => ({
      key, label: factLabel(key, s), a: s.a, need: needScore(s),
      avg: s.c ? s.t / s.c / 1000 : null, missed: s.w, fresh: seen.has(key),
    }))
    .sort((a, b) => b.need - a.need)
    .slice(0, 6);
}

export function useMentalMath() {
  const [prefs, setPrefs] = useState(initialPrefs);
  const [cursor, setCursorState] = useState(0);
  const cursorRef = useRef(0);
  const setCursor = useCallback((c) => { cursorRef.current = c; setCursorState(c); }, []);
  const [game, setGame] = useState(FRESH);
  const [secs, setSecs] = useState(SPRINT_S);
  const [result, setResult] = useState(null);

  // One best per set (SETS is constant, so the hook order is stable).
  const bests = Object.fromEntries(SETS.map((s) => [s.id, useBest(`mental-math-${s.id}`)])); // eslint-disable-line react-hooks/rules-of-hooks

  const gRef = useRef(game);
  gRef.current = game;
  const pRef = useRef(prefs);
  pRef.current = prefs;
  const statsRef = useRef(null);
  if (!statsRef.current) statsRef.current = loadStats();
  const shownAt = useRef(0);
  const clockRef = useRef(0);
  const secsRef = useRef(SPRINT_S);
  const barRef = useRef(null);
  const recent = useRef([]);
  const seen = useRef(new Set());
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => savePrefs(prefs), [prefs]);

  const judgeRef = useRef(null);
  const input = useTextInput({
    onSubmit: (v) => judgeRef.current(v, true),
    onChange: (v) => judgeRef.current(v, false),
    maxLength: 7,
    allow: /^[0-9-]$/,
    submitKeys: ['Enter'],
    lowercase: false,
  });
  const clearInput = input.clear;

  const draw = useCallback(() => {
    const p = pRef.current;
    const f = nextFact(p.setId, { tables: p.tables, stats: statsRef.current, recent: recent.current });
    recent.current = [f.key, ...recent.current].slice(0, RECENT);
    shownAt.current = performance.now();
    return f;
  }, []);

  const start = useCallback(() => {
    clearTimeout(timer.current);
    recent.current = [];
    seen.current = new Set();
    clockRef.current = 0;
    secsRef.current = pRef.current.format === 'sprint' ? SPRINT_S : 0;
    setSecs(secsRef.current);
    if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
    setResult(null);
    clearInput();
    setGame({ ...FRESH, phase: 'play', fact: draw(), id: 1 });
    sfx.step();
  }, [clearInput, draw]);

  const finish = useCallback((reason) => {
    clearTimeout(timer.current);
    const g = gRef.current;
    const p = pRef.current;
    if (g.phase !== 'play' && g.phase !== 'wrong') return;
    saveStats(statsRef.current);
    const okLog = g.log.filter((l) => l.ok);
    const avg = okLog.length ? okLog.reduce((t, l) => t + l.ms, 0) / okLog.length / 1000 : null;
    const scored = p.format === 'sprint' && reason === 'time';
    const r = {
      setId: p.setId, format: p.format, reason, score: g.score, attempts: g.attempts,
      acc: g.attempts ? Math.round((100 * g.score) / g.attempts) : 0, avg, bestStreak: g.bestStreak,
      seconds: Math.round(clockRef.current), isNew: false, scored,
    };
    if (scored) {
      r.isNew = bests[p.setId][1](g.score) && g.score > 0;
      r.history = pushHistory(p.setId, { score: g.score, acc: r.acc, at: Date.now() });
    } else {
      r.history = loadHistory()[p.setId] ?? [];
    }
    r.slow = slowFacts(statsRef.current, p.setId, seen.current);
    setResult(r);
    setGame({ ...g, phase: 'over' });
    if (r.isNew) sfx.win(); else sfx.lose();
  }, [bests]);

  /** Called on every edit (auto-submit when exact) and on Enter (wrong unless exact). */
  const judge = useCallback((v, submitted) => {
    const g = gRef.current;
    if (g.phase !== 'play' || !g.fact) return;
    const ok = v === String(g.fact.a);
    if (!ok && !submitted) return;
    const ms = performance.now() - shownAt.current;
    recordFact(statsRef.current, g.fact, ok, ms);
    seen.current.add(g.fact.key);
    saveStats(statsRef.current);
    const streak = ok ? g.streak + 1 : 0;
    const base = {
      ...g, attempts: g.attempts + 1, streak, bestStreak: Math.max(g.bestStreak, streak),
      log: [...g.log, { ok, ms, q: g.fact.q, a: g.fact.a, id: g.id }].slice(-60),
      last: { ok, ms, q: g.fact.q, a: g.fact.a, typed: v, id: g.id },
    };
    if (ok) {
      clearInput();
      setGame({ ...base, score: g.score + 1, fact: draw(), id: g.id + 1 });
      sfx.ok();
      if (streak > 0 && streak % 10 === 0) setTimeout(() => tone(1320, 0.12, 'triangle', 0.05), 140);
      return;
    }
    setGame({ ...base, phase: 'wrong' });
    sfx.bad();
    timer.current = setTimeout(() => {
      clearInput();
      setGame((cur) => (cur.phase === 'wrong' ? { ...cur, phase: 'play', fact: draw(), id: cur.id + 1 } : cur));
    }, WRONG_MS);
  }, [clearInput, draw]);
  judgeRef.current = judge;

  const running = game.phase === 'play' || game.phase === 'wrong';
  useRaf((dt) => {
    clockRef.current += dt;
    const sprint = pRef.current.format === 'sprint';
    const t = sprint ? Math.max(0, SPRINT_S - clockRef.current) : clockRef.current;
    if (sprint && barRef.current) {
      barRef.current.style.transform = `scaleX(${t / SPRINT_S})`;
      barRef.current.dataset.low = t < 10 ? '1' : '';
    }
    const s = sprint ? Math.ceil(t) : Math.floor(t);
    if (s !== secsRef.current) {
      secsRef.current = s;
      if (sprint && s > 0 && s <= 5) sfx.step();
      setSecs(s);
    }
    if (sprint && t <= 0) finish('time');
  }, running);

  const toggleTable = useCallback((t) => {
    setPrefs((p) => {
      const has = p.tables.includes(t);
      if (has && p.tables.length === 1) return p;
      const tables = has ? p.tables.filter((x) => x !== t) : [...p.tables, t].sort((a, b) => a - b);
      return { ...p, tables };
    });
    sfx.tick();
  }, []);
  const allTables = useCallback(() => {
    setPrefs((p) => ({ ...p, tables: p.tables.length === ALL_TABLES.length ? [7, 8, 9] : ALL_TABLES }));
    sfx.pop();
  }, []);
  const pickSet = useCallback((setId) => { setPrefs((p) => ({ ...p, setId })); sfx.pop(); }, []);
  const toggleFormat = useCallback(() => {
    setPrefs((p) => ({ ...p, format: p.format === 'sprint' ? 'endless' : 'sprint' }));
    sfx.tick();
  }, []);
  const toSetup = useCallback(() => { setGame(FRESH); setResult(null); sfx.step(); }, []);

  const onKey = useCallback((e) => {
    const g = gRef.current;
    const k = e.key;
    if (g.phase === 'idle' || g.phase === 'over') {
      if (k === 'Enter') { e.preventDefault(); start(); return; }
      if (g.phase === 'over') {
        if (k.toLowerCase() === 's') { e.preventDefault(); toSetup(); }
        return;
      }
      const n = Number(k);
      if (n >= 1 && n <= SETS.length) { e.preventDefault(); pickSet(SETS[n - 1].id); return; }
      if (k.toLowerCase() === 'f' || k === 'Tab') { e.preventDefault(); toggleFormat(); return; }
      if (!SET_BY_ID[pRef.current.setId].tables) return;
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
        setCursor((cursorRef.current + (k === 'ArrowLeft' ? -1 : 1) + ALL_TABLES.length) % ALL_TABLES.length);
        sfx.tick();
      } else if (k === ' ') {
        e.preventDefault();
        toggleTable(ALL_TABLES[cursorRef.current]);
      } else if (k.toLowerCase() === 'a') {
        e.preventDefault();
        allTables();
      }
      return;
    }
    if (k === 'Enter' && e.shiftKey) { e.preventDefault(); finish('quit'); return; }
    if (g.phase !== 'play') {
      if (k === 'Enter' || k === ' ') e.preventDefault();
      return;
    }
    // A minus sign only makes sense as the first character.
    if (k === '-' && input.value) { e.preventDefault(); return; }
    if (input.handleKey(e) && k.length === 1) sfx.tick();
  }, [allTables, finish, input, pickSet, setCursor, start, toSetup, toggleFormat, toggleTable]);

  return {
    prefs, cursor, setCursor, game, secs, result, input, barRef, bests, onKey,
    start, pickSet, toggleFormat, toggleTable, allTables, toSetup,
  };
}
