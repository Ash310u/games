import { useCallback, useMemo, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useRaf, sfx, tone } from '../kit/index.js';
import { LANGS } from './snippets.js';
import { LIVES, levelFor, timeFor, poolFor, nextSnippet, pointsFor, byCategory } from './logic.js';
import { Ask, CategoryBars, CodePanel, Explain, Setup } from './parts.jsx';
import './bug-hunt.css';

const ACCENT = '#f87171';
const IDLE = { phase: 'idle', round: 0, level: 1, score: 0, lives: LIVES, streak: 0, bestStreak: 0, log: [] };

export default function BugHunt({ backHref }) {
  const [langs, setLangs] = useState(['js', 'py', 'sql']);
  const [practice, setPractice] = useState(false);
  const [game, setGame] = useState(IDLE);
  const [typed, setTyped] = useState('');
  const [cursor, setCursor] = useState(0);
  const [secs, setSecs] = useState(0);
  const [best, recordBest] = useBest('bug-hunt');

  const gRef = useRef(game);
  gRef.current = game;
  const typedRef = useRef('');
  const cursorRef = useRef(0);
  const timeRef = useRef(0);
  const secsRef = useRef(0);
  const barRef = useRef(null);

  const counts = useMemo(() => Object.fromEntries(LANGS.map((l) => [l.id, poolFor([l.id]).length])), []);

  const setBuf = useCallback((v) => { typedRef.current = v; setTyped(v); }, []);
  const setCur = useCallback((v) => { cursorRef.current = v; setCursor(v); }, []);

  /** Deal the next snippet; `g` carries score, lives, log… */
  const deal = useCallback((g) => {
    const level = levelFor(g.round);
    const { snippet, reset } = nextSnippet(g.pool, level, g.seen, g.snippet?.id);
    const seen = new Set(reset ? [] : g.seen);
    seen.add(snippet.id);
    const limit = timeFor(level);
    timeRef.current = limit;
    secsRef.current = limit;
    setSecs(limit);
    if (barRef.current) { barRef.current.style.transform = 'scaleX(1)'; barRef.current.dataset.low = ''; }
    setBuf('');
    setCur(0);
    if (level > g.level) sfx.win();
    setGame({ ...g, phase: 'play', level, limit, snippet, seen, picked: null, result: null, pts: 0 });
  }, [setBuf, setCur]);

  const start = useCallback(() => {
    deal({ ...IDLE, practice, pool: poolFor(langs), seen: new Set(), snippet: null, newBest: false });
  }, [deal, langs, practice]);

  const finish = useCallback(() => {
    const g = gRef.current;
    const newBest = !g.practice && recordBest(g.score);
    setGame({ ...g, phase: 'over', newBest });
    if (g.practice) sfx.win(); else sfx.lose();
  }, [recordBest]);

  /** line === null means time ran out. */
  const judge = useCallback((line) => {
    const g = gRef.current;
    if (g.phase !== 'play') return;
    const ok = line === g.snippet.bug;
    const streak = ok ? g.streak + 1 : 0;
    const pts = ok ? pointsFor(g.snippet.diff, timeRef.current, g.limit, g.streak, g.practice) : 0;
    const lives = ok || g.practice ? g.lives : g.lives - 1;
    setGame({
      ...g, phase: 'reveal', picked: line, result: ok ? 'ok' : line === null ? 'timeout' : 'bad', pts,
      score: g.score + pts, lives, streak, bestStreak: Math.max(g.bestStreak, streak), round: g.round + 1,
      log: [...g.log, { cat: g.snippet.cat, ok }],
    });
    setBuf('');
    if (ok) {
      sfx.ok();
      [0, 4, 7, 12].forEach((s, i) => setTimeout(() => tone(523 * 2 ** (s / 12), 0.09, 'triangle', 0.035), 90 + i * 60));
    } else {
      sfx.bad();
    }
  }, [setBuf]);

  const next = useCallback(() => {
    const g = gRef.current;
    if (!g.practice && g.lives <= 0) finish();
    else deal(g);
  }, [deal, finish]);

  useRaf((dt) => {
    timeRef.current = Math.max(0, timeRef.current - dt);
    const t = timeRef.current;
    const bar = barRef.current;
    if (bar) {
      bar.style.transform = `scaleX(${t / gRef.current.limit})`;
      bar.dataset.low = t < 5 ? '1' : '';
    }
    const s = Math.ceil(t);
    if (s !== secsRef.current) {
      secsRef.current = s;
      if (s > 0 && s <= 3) sfx.step();
      setSecs(s);
    }
    if (t <= 0) judge(null);
  }, game.phase === 'play' && !game.practice);

  const onDigit = useCallback((d) => {
    const n = gRef.current.snippet.lines.length;
    const buf = typedRef.current + d;
    const num = Number(buf);
    if (buf === '0') return;
    if (num > n) { setBuf(''); sfx.step(); return; }
    // wait for a second digit (or Enter) only while a two-digit line is still possible
    if (num * 10 <= n && buf.length === 1) { setBuf(buf); sfx.tick(); return; }
    judge(num);
  }, [judge, setBuf]);

  const onKey = useCallback((e) => {
    const g = gRef.current;
    const k = e.key;
    if (g.phase === 'idle' || g.phase === 'over') {
      if (k === 'Enter') { e.preventDefault(); start(); return; }
      if (g.phase !== 'idle') return;
      const lang = LANGS.find((l) => l.key === k.toLowerCase());
      if (lang) { e.preventDefault(); toggleLang(lang.id); return; }
      if (k.toLowerCase() === 'm') { e.preventDefault(); setPractice((p) => !p); sfx.tick(); }
      return;
    }
    if (g.practice && k.toLowerCase() === 'q') { e.preventDefault(); finish(); return; }
    if (g.phase === 'reveal') {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); next(); }
      return;
    }
    const n = g.snippet.lines.length;
    if (/^[0-9]$/.test(k)) { e.preventDefault(); onDigit(k); return; }
    if (k === 'Enter') {
      e.preventDefault();
      if (typedRef.current) judge(Number(typedRef.current));
      else if (cursorRef.current) judge(cursorRef.current);
      return;
    }
    if (k === 'Backspace') { e.preventDefault(); setBuf(''); return; }
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      setBuf('');
      const c = cursorRef.current;
      const nextC = k === 'ArrowDown' ? (c >= n ? 1 : c + 1) : (c <= 1 ? n : c - 1);
      setCur(nextC);
      sfx.tick();
    }
  // toggleLang is stable enough: it only uses the state setter
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finish, judge, next, onDigit, setBuf, setCur, start]);

  function toggleLang(id) {
    setLangs((cur) => {
      if (cur.includes(id)) return cur.length > 1 ? cur.filter((x) => x !== id) : cur;
      return [...cur, id];
    });
    sfx.tick();
  }

  const playing = game.phase === 'play' || game.phase === 'reveal';
  const g = game;
  const correct = g.log.filter((x) => x.ok).length;
  const acc = g.log.length ? Math.round((100 * correct) / g.log.length) : 0;
  const lastRound = !g.practice && g.lives <= 0;

  const stats = [
    { label: 'level', value: playing || g.phase === 'over' ? g.level : '–' },
    { label: 'score', value: g.score, tone: 'accent' },
    {
      label: 'lives',
      value: g.practice && playing ? '∞' : '♥'.repeat(Math.max(0, g.lives)) || '–',
      tone: !g.practice && playing && g.lives <= 1 ? 'bad' : undefined,
    },
    { label: 'streak', value: g.streak, tone: g.streak >= 3 ? 'good' : undefined },
    { label: 'time', value: playing && !g.practice ? `${secs}s` : '–', tone: playing && !g.practice && secs <= 5 ? 'bad' : undefined },
    { label: 'best', value: best ?? '–' },
  ];
  const hints = [
    <><kbd>1</kbd>–<kbd>9</kbd> pick a line</>,
    <><kbd>1</kbd><kbd>2</kbd> lines 10+ (or <kbd>1</kbd> <kbd>Enter</kbd>)</>,
    <><kbd>↑</kbd><kbd>↓</kbd> + <kbd>Enter</kbd> or click</>,
    <><kbd>Enter</kbd> next</>,
    ...(g.practice && playing ? [<><kbd>Q</kbd> finish practice</>] : []),
  ];

  return (
    <GameShell title="Bug Hunt" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="bh-root">
      {g.snippet && g.phase !== 'idle' && (
        <div className={`bh-board bh-ph-${g.phase}`} data-phase={g.phase} data-bug={import.meta.env.DEV ? g.snippet.bug : undefined}>
          <div className="bh-top">
            <span key={g.level} className="bh-level">level {g.level}</span>
            <span className="bh-round">#{g.round + (g.phase === 'play' ? 1 : 0)}</span>
            {g.practice
              ? <span className="bh-practice">practice · no clock</span>
              : <div className="bh-timer"><div ref={barRef} className="bh-timer-fill" /></div>}
          </div>
          <div className="bh-main">
            <CodePanel
              key={g.snippet.id + g.round}
              snippet={g.snippet}
              revealed={g.phase !== 'play'}
              picked={g.picked}
              result={g.result}
              typed={typed}
              cursor={cursor}
              onPick={judge}
            />
            {g.phase === 'play'
              ? <Ask count={g.snippet.lines.length} typed={typed} practice={g.practice} />
              : <Explain key={g.round} snippet={g.snippet} result={g.result} picked={g.picked} pts={g.pts} last={lastRound} />}
          </div>
        </div>
      )}

      {g.phase === 'idle' && (
        <Overlay
          eyebrow="read · spot · learn"
          title="Bug Hunt"
          text="Each snippet hides exactly one buggy line. Find it, then see the fix."
          bullets={[
            'Press the line number (1–9, or two digits for 10+). Clicking works too.',
            'Right: the fix appears as a mini diff with a short why. Wrong: you see the answer.',
            'Bugs get subtler each level and the clock gets shorter. Faster picks score more.',
            'Timed: 3 lives. Practice: no clock, no lives, just learn.',
          ]}
          action={`Press Enter to start ${practice ? 'practice' : ''}`.trim()}
          onAction={start}
        >
          <Setup langs={langs} practice={practice} counts={counts} onLang={toggleLang} onMode={setPractice} />
        </Overlay>
      )}

      {g.phase === 'over' && (
        <Overlay
          eyebrow={g.practice ? 'practice done' : g.newBest ? 'new best!' : 'out of lives'}
          title={g.practice ? 'Session summary' : 'Game over'}
          text={g.practice ? `${correct} of ${g.log.length} bugs found` : `Best ${best ?? g.score}`}
          stats={[
            { label: 'score', value: g.score, big: true },
            { label: 'accuracy', value: `${acc}%` },
            { label: 'level', value: g.level },
            { label: 'best streak', value: g.bestStreak },
          ]}
          action="Press Enter to play again"
          onAction={start}
        >
          <CategoryBars rows={byCategory(g.log)} />
        </Overlay>
      )}
    </GameShell>
  );
}
