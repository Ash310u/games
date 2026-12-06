import { useEffect, useRef, useState } from 'react';
import { KEYMAPS } from './logic.js';
import './preview.css';

// Scripted demo: 3×3 watch → repeat → correct, grid grows to 4×4, watch → repeat → correct, loop.
const ROUNDS = [
  { size: 3, seq: [4, 0, 8, 5] },
  { size: 4, seq: [5, 15, 2, 9, 12] },
];
const LIGHT = 430, GAP = 140, PRESS = 230, PRESS_GAP = 170;

function buildScript() {
  const out = []; // [delayMs, patch]
  ROUNDS.forEach(({ size, seq }, r) => {
    const total = seq.length;
    out.push([r ? 700 : 450, { size, seq: total, phase: 'watch', grew: r > 0, step: -1, pos: 0, lit: null }]);
    if (r) out.push([900, { grew: false }]);
    seq.forEach((t, i) => {
      out.push([i || r ? GAP : 350, { lit: t, kind: 'watch', step: i }]);
      out.push([LIGHT, { lit: null }]);
    });
    out.push([380, { phase: 'input' }]);
    seq.forEach((t, i) => {
      out.push([i ? PRESS_GAP : 420, { lit: t, kind: 'press', pos: i + 1 }]);
      out.push([PRESS, { lit: null }]);
    });
    out.push([140, { phase: 'success' }]);
  });
  out.push([1000, { phase: 'fade' }]);
  return out;
}
const SCRIPT = buildScript();
const START = { size: 3, seq: ROUNDS[0].seq.length, phase: 'watch', grew: false, step: -1, pos: 0, lit: null, kind: null };
// Static frame for reduced motion: mid-watch on the 3×3 board.
const STILL = { ...START, step: 1, lit: 0, kind: 'watch' };

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [s, setS] = useState(() => (reduced() ? STILL : START));
  const idx = useRef(0);

  useEffect(() => {
    if (!active || reduced()) return undefined;
    let timer = 0;
    const tick = () => {
      if (idx.current >= SCRIPT.length) { idx.current = 0; setS(START); }
      const [delay, patch] = SCRIPT[idx.current];
      timer = setTimeout(() => {
        idx.current++;
        setS((p) => ({ ...p, ...patch }));
        tick();
      }, delay);
    };
    tick();
    return () => clearTimeout(timer);
  }, [active]);

  const { size, phase, lit, kind, step, pos, seq, grew } = s;
  const keys = KEYMAPS[size];
  let label = 'Watch…', tone = 'watch';
  if (phase === 'watch' && grew) label = `Grid grows to ${size}×${size}`;
  else if (phase === 'input') { label = 'Your turn'; tone = 'turn'; }
  else if (phase === 'success' || phase === 'fade') { label = 'Correct!'; tone = 'good'; }
  const filled = phase === 'watch' ? step + 1 : phase === 'input' ? pos : seq;

  return (
    <div className={`pv-eg-root ${phase === 'fade' ? 'is-fade' : ''}`}>
      <div className={`pv-eg-phase is-${tone}`}>
        <div className="pv-eg-label" key={label}>{label}</div>
        <div className="pv-eg-progress">
          <span className="pv-eg-dots">
            {Array.from({ length: seq }, (_, i) => <i key={i} className={i < filled ? 'on' : ''} />)}
          </span>
          <span className="pv-eg-count">{phase === 'watch' ? `${seq} steps` : `${phase === 'input' ? pos : seq}/${seq}`}</span>
        </div>
      </div>
      <div className={`pv-eg-board is-${phase}`}>
        <div key={size} className="pv-eg-grid" style={{ '--n': size }}>
          {Array.from({ length: size * size }, (_, i) => (
            <span
              key={i}
              className={`pv-eg-tile ${lit === i ? `is-lit is-${kind}` : ''}`}
              style={{ animationDelay: `${(Math.floor(i / size) + (i % size)) * 45}ms` }}
            >
              <b>{keys[i]}</b>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
