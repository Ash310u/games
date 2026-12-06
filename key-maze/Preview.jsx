import { useEffect, useRef, useState } from 'react';
import './preview.css';

// A fixed 7x4 maze (a spanning tree), written as edges between cells.
const COLS = 7, ROWS = 4;
const id = (x, y) => y * COLS + x;
const EDGES = [
  [0, 0, 1, 0], [0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 2, 1], [2, 1, 2, 0], [2, 0, 3, 0], [3, 0, 4, 0],
  [4, 0, 5, 0], [5, 0, 6, 0], [6, 0, 6, 1], [6, 1, 5, 1], [4, 0, 4, 1], [4, 1, 4, 2], [4, 2, 5, 2],
  [5, 2, 6, 2], [5, 2, 5, 3], [5, 3, 6, 3], [2, 1, 3, 1], [3, 1, 3, 2], [3, 2, 3, 3], [3, 3, 4, 3],
  [0, 1, 0, 2], [0, 2, 1, 2], [1, 2, 2, 2], [2, 2, 2, 3], [2, 3, 1, 3], [1, 3, 0, 3],
].map(([a, b, c, d]) => [id(a, b), id(c, d)]);
const NB = Array.from({ length: COLS * ROWS }, () => []);
for (const [a, b] of EDGES) { NB[a].push(b); NB[b].push(a); }
const GOAL = COLS * ROWS - 1;
const PATH = [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [5, 2], [5, 3], [6, 3]].map(([x, y]) => id(x, y));
const SHUFFLE_AT = 5; // reshuffle after this many moves

// Letters like the real game: distinct from everything within two steps. Seeded, so it is stable.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function letters(seed) {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const out = new Array(COLS * ROWS).fill(null);
  for (let c = 0; c < out.length; c++) {
    const taken = new Set();
    for (const n of NB[c]) { taken.add(out[n]); for (const m of NB[n]) if (m !== c) taken.add(out[m]); }
    const free = ALPHABET.split('').filter((l) => !taken.has(l));
    out[c] = free[Math.floor(rnd() * free.length)];
  }
  return out;
}
const SETS = [letters(7), letters(1234)];

// Wall segments (in cell units) wherever two adjacent cells are not linked.
const linked = (a, b) => NB[a].includes(b);
const WALLS = [];
const BRIDGES = [];
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
  const c = id(x, y);
  if (x < COLS - 1) (linked(c, c + 1) ? BRIDGES.push([x + 0.5, y + 0.5, 1, 0]) : WALLS.push(`M${x + 1} ${y}V${y + 1}`));
  if (y < ROWS - 1) (linked(c, c + COLS) ? BRIDGES.push([x + 0.5, y + 0.5, 0, 1]) : WALLS.push(`M${x} ${y + 1}H${x + 1}`));
}

// Script: [delay before frame (ms), { step, set, clear }]
const FRAMES = [[450, { step: 0, set: 0 }]];
for (let i = 1; i < PATH.length; i++) {
  FRAMES.push([i === 1 ? 750 : i === SHUFFLE_AT + 1 ? 520 : 480, { step: i, set: i > SHUFFLE_AT ? 1 : 0 }]);
  if (i === SHUFFLE_AT) FRAMES.push([380, { step: i, set: 1, shuffled: true }]);
}
FRAMES.push([350, { step: PATH.length - 1, set: 1, clear: true }]);
FRAMES.push([1300, { step: PATH.length - 1, set: 1, clear: true, end: true }]);
const SHUFFLE_MS = FRAMES.slice(1, SHUFFLE_AT + 2).reduce((t, [d]) => t + d, 0);

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [still] = useState(reducedMotion);
  const [st, setSt] = useState({ f: 0, loop: 0 });
  const timer = useRef(0);

  useEffect(() => {
    if (!active || still) return undefined;
    let { f, loop } = st;
    const next = () => FRAMES[(f + 1) % FRAMES.length][0];
    const tick = () => {
      f++;
      if (f >= FRAMES.length) { f = 0; loop++; }
      setSt({ f, loop });
      timer.current = setTimeout(tick, next());
    };
    timer.current = setTimeout(tick, next());
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, still]);

  const s = still ? { step: 3, set: 0 } : FRAMES[st.f][1];
  const pos = PATH[s.step];
  const lts = SETS[s.set];
  const nb = new Set(s.clear ? [] : NB[pos]);
  const trail = new Set(PATH.slice(0, s.step + 1));
  const typed = s.step > 0 ? SETS[s.step > SHUFFLE_AT ? 1 : 0][pos] : null;
  const px = pos % COLS, py = Math.floor(pos / COLS);

  return (
    <div className={`pv-km-root ${active && !still ? '' : 'is-paused'} ${s.end ? 'is-out' : ''} ${s.step === 0 ? 'is-reset' : ''}`}>
      <div className="pv-km-top">
        <span className="pv-km-key" key={`k${st.loop}-${s.step}`}>{typed ?? '·'}</span>
        <span className="pv-km-label">reshuffle</span>
        <span className="pv-km-bar">
          <i key={`b${st.loop}-${s.set}`} style={{ animationDuration: `${SHUFFLE_MS}ms` }} />
        </span>
      </div>

      <div className="pv-km-wrap">
        <div className="pv-km-board">
          <svg className="pv-km-lines" viewBox={`0 0 ${COLS} ${ROWS}`} preserveAspectRatio="none" aria-hidden="true">
            <g className="pv-km-bridges">
              {BRIDGES.map(([x, y, dx, dy], i) => (
                <rect key={i} x={dx ? x : x - 0.26} y={dy ? y : y - 0.26} width={dx ? 1 : 0.52} height={dy ? 1 : 0.52} rx={0.08} />
              ))}
            </g>
            <path className="pv-km-walls" d={WALLS.join('')} />
            <rect className="pv-km-walls" x={0} y={0} width={COLS} height={ROWS} rx={0.15} fill="none" />
          </svg>
          {lts.map((l, i) => {
            const cls = ['pv-km-tile'];
            if (nb.has(i)) cls.push('is-nb');
            if (trail.has(i)) cls.push('is-trail');
            if (i === pos) cls.push('is-here');
            if (i === GOAL) cls.push('is-goal');
            return (
              <div key={i} className={cls.join(' ')} style={{ '--x': i % COLS, '--y': Math.floor(i / COLS) }}>
                <span key={`${st.loop}-${s.set}`} className={`pv-km-letter ${s.set ? 'flip' : ''}`}>{l}</span>
                {i === GOAL && <span className="pv-km-star">★</span>}
                {i === pos && s.step > 0 && <span key={`r${st.loop}-${s.step}`} className="pv-km-ring" />}
              </div>
            );
          })}
          <div className="pv-km-token" style={{ '--x': px, '--y': py }}><span /></div>
        </div>
        {s.clear && <div key={`c${st.loop}`} className="pv-km-banner">Level clear <em>perfect route</em></div>}
      </div>
    </div>
  );
}
