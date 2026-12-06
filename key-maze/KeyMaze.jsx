import { useEffect, useReducer, useRef } from 'react';
import { GameShell, Overlay, useBest, useRaf, sfx, tone } from '../kit/index.js';
import Board from './Board.jsx';
import { DIRS, assignLetters, generateMaze, levelConfig, neighbours, shortestPath, step } from './maze.js';
import './key-maze.css';

const LIVES = 3;
const BANNER_MS = 1600;
const GRACE_MS = 350; // old letters still count this long after a reshuffle
const ARROWS = { ArrowUp: DIRS[0], ArrowRight: DIRS[1], ArrowDown: DIRS[2], ArrowLeft: DIRS[3] };

function makeLevel(n) {
  const cfg = levelConfig(n);
  const maze = generateMaze(cfg.cols, cfg.rows, cfg.extra);
  const shortest = shortestPath(maze, maze.start, maze.goal);
  const timeLimit = Math.round(shortest * cfg.pace + 20);
  return resetAttempt({ n, maze, shortest, timeLimit, interval: cfg.interval, shuffleId: 0 });
}

/** Back to the start tile with a fresh clock (new level, or retry after a timeout). */
function resetAttempt(L) {
  L.pos = L.maze.start;
  L.moves = 0;
  L.trail = new Uint8Array(L.maze.open.length);
  L.trail[L.pos] = 1;
  L.letters = assignLetters(L.maze);
  L.prevLetters = null;
  L.graceUntil = 0;
  L.shuffleId++;
  L.timeLeft = L.timeLimit;
  L.shownSec = L.timeLimit;
  L.shuffleLeft = L.interval;
  L.warn = false;
  return L;
}

const freshGame = (level = makeLevel(1)) => ({
  phase: 'start', level, score: 0, lives: LIVES, cleared: 0, perfects: 0, misses: 0, newBest: false, banner: null,
});

export default function KeyMaze({ backHref }) {
  const g = useRef(null);
  if (!g.current) g.current = freshGame();
  const [, render] = useReducer((x) => x + 1, 0);
  const [best, record] = useBest('key-maze');
  const boardRef = useRef(null);
  const barRef = useRef(null);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const later = (fn) => { clearTimeout(timer.current); timer.current = setTimeout(() => { fn(); render(); }, BANNER_MS); };

  const pulse = (cls) => {
    const el = boardRef.current;
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth; // restart the CSS animation
    el.classList.add(cls);
  };

  const start = () => {
    const prev = g.current;
    g.current = freshGame(prev.phase === 'start' ? resetAttempt(prev.level) : makeLevel(1));
    g.current.phase = 'play';
    sfx.ok();
    render();
  };

  const clearLevel = () => {
    const s = g.current, L = s.level;
    const perfect = L.moves === L.shortest;
    const timeBonus = Math.ceil(L.timeLeft) * 10;
    const levelBonus = 100 * L.n;
    const perfectBonus = perfect ? 250 + 50 * L.n : 0;
    s.score += timeBonus + levelBonus + perfectBonus;
    s.cleared++;
    if (perfect) s.perfects++;
    s.banner = { kind: 'clear', title: `Level ${L.n} clear`, perfect, lines: [`+${levelBonus} level`, `+${timeBonus} time`, perfect && `+${perfectBonus} perfect route`].filter(Boolean) };
    sfx.win();
    later(() => { s.level = makeLevel(L.n + 1); s.banner = null; });
  };

  const timeUp = () => {
    const s = g.current;
    s.lives--;
    s.level.timeLeft = 0;
    if (s.lives <= 0) {
      s.phase = 'over';
      s.newBest = record(s.score);
      sfx.lose();
      return;
    }
    s.banner = { kind: 'timeout', title: "Time's up", lines: [`${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left`, 'restarting the level'] };
    sfx.lose();
    later(() => { resetAttempt(s.level); s.banner = null; });
  };

  const moveTo = (cell, typed) => {
    const s = g.current, L = s.level;
    L.pos = cell;
    L.moves++;
    if (!L.trail[cell]) {
      L.trail[cell] = 1;
      if (typed) s.score += 10; // only new tiles score, so pacing back and forth earns nothing
    }
    if (typed) tone(520 + (L.moves % 6) * 60, 0.05, 'triangle', 0.04);
    else sfx.tick();
    if (cell === L.maze.goal) clearLevel();
    render();
  };

  const typeLetter = (ch) => {
    const s = g.current, L = s.level;
    const nbs = neighbours(L.maze, L.pos);
    let target = nbs.find((c) => L.letters[c] === ch);
    if (target === undefined && L.prevLetters && performance.now() < L.graceUntil) {
      target = nbs.find((c) => L.prevLetters[c] === ch);
    }
    if (target !== undefined) return moveTo(target, true);
    s.misses++;
    s.score = Math.max(0, s.score - 5);
    sfx.bad();
    pulse('is-miss');
    render();
  };

  const onKey = (e) => {
    const s = g.current;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (s.phase !== 'play') start();
      return;
    }
    if (s.phase !== 'play' || s.banner || e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = ARROWS[e.key];
    if (dir) {
      e.preventDefault();
      const to = step(s.level.maze, s.level.pos, dir);
      if (to >= 0) moveTo(to, false);
      else { tone(140, 0.06, 'square', 0.025); pulse('is-bump'); }
      return;
    }
    if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
      e.preventDefault();
      typeLetter(e.key.toUpperCase());
    }
  };

  const playing = g.current.phase === 'play';
  useRaf((dt) => {
    const s = g.current, L = s.level;
    if (s.phase !== 'play' || s.banner) return;
    L.timeLeft -= dt;
    L.shuffleLeft -= dt;
    let changed = false;
    if (L.shuffleLeft <= 1 && !L.warn) { L.warn = true; changed = true; tone(880, 0.05, 'sine', 0.03); }
    if (L.shuffleLeft <= 0) {
      L.prevLetters = L.letters;
      L.graceUntil = performance.now() + GRACE_MS;
      L.letters = assignLetters(L.maze);
      L.shuffleId++;
      L.shuffleLeft = L.interval;
      L.warn = false;
      sfx.pop();
      changed = true;
    }
    if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0, L.shuffleLeft / L.interval)})`;
    const sec = Math.max(0, Math.ceil(L.timeLeft));
    if (sec !== L.shownSec) { L.shownSec = sec; changed = true; }
    if (L.timeLeft <= 0) { timeUp(); changed = true; }
    if (changed) render();
  }, playing);

  const s = g.current, L = s.level;
  const secs = Math.max(0, Math.ceil(L.timeLeft));
  const stats = [
    { label: 'level', value: L.n, tone: 'accent' },
    { label: 'score', value: s.score },
    { label: 'moves', value: `${L.moves} / ${L.shortest}`, tone: L.moves > L.shortest ? 'bad' : undefined },
    { label: 'time', value: `${secs}s`, tone: playing && secs <= 10 ? 'bad' : undefined },
    { label: 'lives', value: '♥'.repeat(s.lives) + '♡'.repeat(LIVES - s.lives), tone: s.lives <= 1 ? 'bad' : 'good' },
  ];
  const hints = [
    <><kbd>A</kbd>–<kbd>Z</kbd> step onto the tile with that letter</>,
    <><kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> fallback (no points)</>,
    <><kbd>Enter</kbd> start / restart</>,
  ];

  return (
    <GameShell title="Key Maze" accent="#facc15" backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="km-root">
      <div className="km-wrap">
        <div className="km-top">
          <span className="km-label">level {L.n} · shortest route {L.shortest}</span>
          <div className={`km-bar ${L.warn ? 'is-warn' : ''}`}><i ref={barRef} /></div>
          <span className="km-label">reshuffle every {L.interval.toFixed(1)}s</span>
        </div>
        <div className="km-boardwrap">
          <Board level={L} letters={L.letters} pos={L.pos} moves={L.moves} warn={L.warn} shuffleId={L.shuffleId} boardRef={boardRef} />
          {s.banner && <Banner banner={s.banner} />}
        </div>
      </div>

      {s.phase === 'start' && (
        <Overlay
          eyebrow="letter navigation"
          title="Key Maze"
          bullets={[
            'Every tile has a letter. Type a neighbouring tile’s letter to step onto it.',
            'Reach the pulsing star before the clock runs out. Walls block the way.',
            'Letters reshuffle every few seconds; the bar warns you just before.',
            'Typed moves score, arrow keys don’t. Match the shortest route for a bonus.',
          ]}
          onAction={start}
        />
      )}
      {s.phase === 'over' && (
        <Overlay
          eyebrow={s.newBest ? 'new best!' : 'game over'}
          title="Out of lives"
          stats={[
            { label: 'score', value: s.score, big: true },
            { label: 'levels cleared', value: s.cleared },
            { label: 'perfect routes', value: s.perfects },
            { label: 'best', value: best ?? s.score },
          ]}
          action="Press Enter to play again"
          onAction={start}
        />
      )}
    </GameShell>
  );
}

function Banner({ banner }) {
  return (
    <div className={`km-banner is-${banner.kind}`}>
      <b>{banner.title}</b>
      {banner.perfect && <em>perfect route</em>}
      {banner.lines.map((l) => <span key={l}>{l}</span>)}
    </div>
  );
}
