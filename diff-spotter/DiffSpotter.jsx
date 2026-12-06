import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useRaf, sfx, tone } from '../kit/index.js';
import { LIVES, timeFor, makePuzzle, pointsFor } from './rounds.js';
import { CodePane } from './Code.jsx';
import { ModePicker, TypeBreakdown, Subtlety } from './parts.jsx';
import './diff-spotter.css';

const ACCENT = '#fbbf24';
const OK_MS = 1500;
const BAD_MS = 2600;

const FRESH = {
  round: 0, score: 0, streak: 0, bestStreak: 0, lives: LIVES, correct: 0, total: 0,
  byType: {}, puzzle: null, picked: null, result: null, lastPts: 0, recent: [], newBest: false,
};

export default function DiffSpotter({ backHref }) {
  const [game, setGame] = useState({ ...FRESH, phase: 'idle', mode: 'classic' });
  const [mode, setMode] = useState('classic');
  const [typed, setTyped] = useState('');
  const [hover, setHover] = useState(-1);
  const [secs, setSecs] = useState(0);
  const [best, recordBest] = useBest('diff-spotter');

  const gRef = useRef(game);
  gRef.current = game;
  const typedRef = useRef('');
  const timeRef = useRef(0);
  const limitRef = useRef(1);
  const secsRef = useRef(0);
  const barRef = useRef(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const setBuf = useCallback((v) => { typedRef.current = v; setTyped(v); }, []);

  const nextRound = useCallback((g) => {
    const round = g.round + 1;
    const puzzle = makePuzzle(round, g.recent, g.puzzle?.label);
    limitRef.current = timeFor(round);
    timeRef.current = limitRef.current;
    secsRef.current = Math.ceil(limitRef.current);
    setSecs(secsRef.current);
    if (barRef.current) { barRef.current.style.transform = 'scaleX(1)'; barRef.current.dataset.low = ''; }
    setBuf('');
    setGame({ ...g, phase: 'play', round, puzzle, picked: null, result: null, recent: [...g.recent, puzzle.file].slice(-10) });
  }, [setBuf]);

  const start = useCallback((m) => {
    clearTimeout(timer.current);
    setMode(m);
    nextRound({ ...FRESH, mode: m });
  }, [nextRound]);

  const finish = useCallback((g) => {
    clearTimeout(timer.current);
    const newBest = g.mode === 'classic' && g.total > 0 && recordBest(g.score);
    setGame({ ...g, phase: 'over', newBest });
    sfx.lose();
  }, [recordBest]);

  const advance = useCallback(() => {
    const g = gRef.current;
    if (g.phase !== 'reveal') return;
    clearTimeout(timer.current);
    if (g.mode === 'classic' && g.lives <= 0) finish(g);
    else nextRound(g);
  }, [finish, nextRound]);

  /** n is the picked 1-based line, or null when the clock ran out. */
  const answer = useCallback((n) => {
    const g = gRef.current;
    if (g.phase !== 'play') return;
    const { puzzle } = g;
    const ok = n === puzzle.line + 1;
    const classic = g.mode === 'classic';
    const streak = ok ? g.streak + 1 : 0;
    const pts = ok ? pointsFor(puzzle.tier, g.streak, classic ? timeRef.current : 0) : 0;
    const [hit, seen] = g.byType[puzzle.label] ?? [0, 0];
    setBuf('');
    setGame({
      ...g, phase: 'reveal', picked: n, result: ok ? 'ok' : n === null ? 'timeout' : 'bad', lastPts: pts,
      score: g.score + pts, streak, bestStreak: Math.max(g.bestStreak, streak),
      lives: ok || !classic ? g.lives : g.lives - 1,
      correct: g.correct + (ok ? 1 : 0), total: g.total + 1,
      byType: { ...g.byType, [puzzle.label]: [hit + (ok ? 1 : 0), seen + 1] },
    });
    if (ok) {
      sfx.ok();
      [0, 4, 7].forEach((st, i) => setTimeout(() => tone(660 * 2 ** (st / 12), 0.09, 'sine', 0.04), 90 + i * 60));
    } else {
      sfx.bad();
    }
    timer.current = setTimeout(advance, ok ? OK_MS : BAD_MS);
  }, [advance, setBuf]);

  useRaf((dt) => {
    timeRef.current = Math.max(0, timeRef.current - dt);
    const t = timeRef.current;
    const bar = barRef.current;
    if (bar) {
      bar.style.transform = `scaleX(${t / limitRef.current})`;
      bar.dataset.low = t < 3 ? '1' : '';
    }
    const s = Math.ceil(t);
    if (s !== secsRef.current) {
      secsRef.current = s;
      if (s > 0 && s <= 3) sfx.step();
      setSecs(s);
    }
    if (t <= 0) answer(null);
  }, game.phase === 'play' && game.mode === 'classic');

  const onDigit = useCallback((d) => {
    const total = gRef.current.puzzle.left.length;
    const buf = typedRef.current + d;
    const n = Number(buf);
    if (n < 1 || n > total) { sfx.step(); return; }
    if (n * 10 <= total) { setBuf(buf); sfx.tick(); return; }
    answer(n);
  }, [answer, setBuf]);

  const onKey = useCallback((e) => {
    const g = gRef.current;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (g.phase === 'idle' || g.phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(mode); }
      else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.key)) {
        e.preventDefault();
        setMode((m) => (m === 'classic' ? 'practice' : 'classic'));
        sfx.tick();
      } else if (e.key === 'p' || e.key === 'c') {
        e.preventDefault();
        setMode(e.key === 'p' ? 'practice' : 'classic');
        sfx.tick();
      }
      return;
    }
    if (g.phase === 'reveal') {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); }
      return;
    }
    if (g.phase !== 'play') return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); onDigit(e.key); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (typedRef.current) answer(Number(typedRef.current));
    } else if (e.key === 'Backspace') { e.preventDefault(); setBuf(''); }
    else if (e.key === 'q' && g.mode === 'practice') { e.preventDefault(); finish(g); }
  }, [advance, answer, finish, mode, onDigit, setBuf, start]);

  const onPick = useCallback((n) => { if (gRef.current.phase === 'play') answer(n); }, [answer]);

  const { puzzle, phase } = game;
  const status = useMemo(() => {
    if (!puzzle) return [];
    const st = [];
    if (phase === 'reveal') {
      st[puzzle.line] = 'answer';
      if (game.picked && game.picked - 1 !== puzzle.line) st[game.picked - 1] = 'wrong';
    } else if (phase === 'play' && typed) {
      st[Number(typed) - 1] = 'typed';
    }
    return st;
  }, [puzzle, phase, game.picked, typed]);

  const playing = phase === 'play' || phase === 'reveal';
  const classic = game.mode === 'classic';
  const stats = [
    { label: 'round', value: game.round || '–' },
    { label: 'score', value: game.score, tone: 'accent' },
    { label: 'streak', value: game.streak, tone: game.streak >= 3 ? 'good' : undefined },
    classic
      ? { label: 'lives', value: '♥'.repeat(Math.max(0, game.lives)) || '–', tone: playing && game.lives <= 1 ? 'bad' : undefined }
      : { label: 'mode', value: 'practice' },
    { label: 'time', value: playing && classic ? `${secs}s` : '–', tone: playing && classic && secs <= 3 ? 'bad' : undefined },
    { label: 'best', value: best ?? '–' },
  ];
  const hints = phase === 'idle' || phase === 'over'
    ? [<><kbd>←</kbd> <kbd>→</kbd> choose mode</>, <><kbd>Enter</kbd> start</>]
    : [
      <><kbd>1</kbd>–<kbd>9</kbd> pick the changed line</>,
      <><kbd>1</kbd><kbd>0</kbd> two digits for 10+ (or <kbd>Enter</kbd>)</>,
      <>or click a line</>,
      <><kbd>Enter</kbd> next</>,
      ...(classic ? [] : [<><kbd>q</kbd> end practice</>]),
    ];

  return (
    <GameShell title="Diff Spotter" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="ds-root">
      {puzzle && (
        <div
          className={`ds-board ds-ph-${phase}${game.result ? ` ds-res-${game.result}` : ''}`}
          data-phase={phase}
          data-answer={import.meta.env.DEV ? puzzle.line + 1 : undefined}
          data-lines={puzzle.left.length}
        >
          <div className="ds-top">
            <span className="ds-round">round {game.round}</span>
            <Subtlety tier={puzzle.tier} />
            {classic
              ? <div className="ds-timer"><div ref={barRef} className="ds-timer-fill" /></div>
              : <span className="ds-practice">practice · no clock</span>}
          </div>

          <div className="ds-panes" key={game.round}>
            {['a', 'b'].map((side) => (
              <CodePane
                key={side}
                side={side}
                file={puzzle.file}
                lang={puzzle.lang}
                lines={side === 'a' ? puzzle.left : puzzle.right}
                status={status}
                range={side === 'a' ? puzzle.diff.a : puzzle.diff.b}
                revealed={phase === 'reveal'}
                hover={phase === 'play' ? hover : -1}
                onPick={onPick}
                onHover={setHover}
              />
            ))}
          </div>

          <Bottom game={game} typed={typed} />
        </div>
      )}

      {phase === 'idle' && (
        <Overlay
          eyebrow="find the one-line change"
          title="Diff Spotter"
          text="Two copies of the same code. Exactly one line was quietly changed."
          bullets={[
            'Type the changed line number (1–9), or two digits for 10+. Clicking works too.',
            'Mutations: flipped operators, off-by-ones, renamed variables, dropped awaits…',
            'Later rounds: longer code, single-character changes, less time.',
          ]}
          onAction={() => start(mode)}
        >
          <ModePicker mode={mode} onPick={setMode} />
        </Overlay>
      )}

      {phase === 'over' && (
        <Overlay
          eyebrow={game.mode === 'practice' ? 'practice summary' : game.newBest ? 'new best!' : 'out of lives'}
          title={game.mode === 'practice' ? 'Session over' : 'Game over'}
          text={game.mode === 'classic' ? `Best ${best ?? game.score}` : 'Practice scores are not saved as best.'}
          stats={[
            { label: 'score', value: game.score, big: true },
            { label: 'accuracy', value: game.total ? `${Math.round((game.correct / game.total) * 100)}%` : '–' },
            { label: 'best streak', value: game.bestStreak },
            { label: 'rounds', value: game.total },
          ]}
          action="Press Enter to play again"
          onAction={() => start(mode)}
        >
          <TypeBreakdown byType={game.byType} />
          <ModePicker mode={mode} onPick={setMode} compact />
        </Overlay>
      )}
    </GameShell>
  );
}

function Bottom({ game, typed }) {
  const { phase, puzzle, result } = game;
  if (phase === 'reveal') {
    const line = puzzle.line + 1;
    return (
      <div className={`ds-bottom ds-msg-${result}`}>
        <span className="ds-verdict">
          {result === 'ok' ? 'spotted' : result === 'timeout' ? 'time up' : `not line ${game.picked}`}
        </span>
        <span className="ds-detail">line <b>{line}</b></span>
        <span className="ds-tag">{puzzle.label}</span>
        {result === 'ok' && <span className="ds-pts">+{game.lastPts}</span>}
        <span className="ds-next"><kbd>Enter</kbd> next</span>
      </div>
    );
  }
  const two = puzzle.left.length >= 10;
  return (
    <div className="ds-bottom">
      <span className="ds-prompt">changed line</span>
      <span className={`ds-input${typed ? ' has' : ''}`}>{typed || <i className="ds-cursor" />}</span>
      <span className="ds-help">{two ? `1–${puzzle.left.length} · two digits or Enter` : `1–${puzzle.left.length}`}</span>
    </div>
  );
}
