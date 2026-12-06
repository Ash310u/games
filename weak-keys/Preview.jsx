import { useEffect, useRef, useState } from 'react';
import './preview.css';

// Scripted demo: a drill full of p / z / y words is typed, the heatmap cools from red to green.
const TEXT = 'puppy zesty pizza';
const FOCUS = ['p', 'z', 'y'];
const MISS_AT = TEXT.indexOf('z');          // the z in "zesty" gets fumbled once
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const BASE = { p: 0.95, z: 0.82, y: 0.7, q: 0.3, x: 0.25, b: 0.22, m: 0.18, k: 0.15, v: 0.2, j: 0.28 };
const heatColor = (w) => `hsl(${Math.round(140 * (1 - w))} 72% ${48 + 6 * (1 - Math.abs(w - 0.5) * 2)}%)`;

function heatAt(pos, missed) {
  const h = {};
  for (const c of ROWS.join('')) h[c] = BASE[c] ?? 0.06;
  for (let i = 0; i < pos; i++) {
    const c = TEXT[i];
    if (FOCUS.includes(c)) h[c] = Math.max(0.08, h[c] - 0.15);
  }
  if (missed) h.z = Math.min(1, h.z + 0.18);
  return h;
}

function buildScript() {
  const out = [[700, { pos: 0 }]];
  for (let i = 0; i < TEXT.length; i++) {
    if (i === MISS_AT) {
      out.push([170, { wrong: 'x', missed: true, pulse: 'z', bad: true }]);
      out.push([420, { wrong: null, bad: false }]);
    }
    out.push([TEXT[i] === ' ' ? 120 : 150 + (i % 3) * 25, { pos: i + 1, pulse: TEXT[i], bad: false }]);
  }
  out.push([350, { phase: 'done', pulse: null }]);
  out.push([2400, { phase: 'fade' }]);
  return out;
}
const SCRIPT = buildScript();
const START = { pos: 0, wrong: null, missed: false, pulse: null, bad: false, phase: 'type' };
const STILL = { ...START, pos: 9, missed: true, pulse: 'y' };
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
      timer = setTimeout(() => { idx.current++; setS((p) => ({ ...p, ...patch })); tick(); }, delay);
    };
    tick();
    return () => clearTimeout(timer);
  }, [active]);

  const { pos, wrong, missed, pulse, bad, phase } = s;
  const heat = heatAt(pos, missed);
  const done = phase !== 'type';

  return (
    <div className={`pv-wk-root ${phase === 'fade' ? 'is-fade' : ''}`}>
      <div className="pv-wk-top">
        <span className="pv-wk-label">{done ? 'improved' : 'focus'}</span>
        {FOCUS.map((c) => <span key={c} className={`pv-wk-cap ${done ? 'is-good' : ''}`}>{c}</span>)}
      </div>

      <div className="pv-wk-text">
        {TEXT.split('').map((ch, i) => (
          <span key={i} className={`pv-wk-ch ${i < pos ? 'ok' : ''} ${FOCUS.includes(ch) && i >= pos ? 'focus' : ''}`}>
            {i === pos && !done && <i className="pv-wk-caret" />}
            {i === pos && wrong ? <em>{wrong}</em> : ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </div>

      <div className="pv-wk-kb">
        {ROWS.map((row, r) => (
          <div key={row} className="pv-wk-row" style={{ '--off': r }}>
            {row.split('').map((c) => (
              <span
                key={c}
                className={`pv-wk-key ${FOCUS.includes(c) ? 'is-focus' : ''} ${pulse === c ? (bad ? 'is-bad' : 'is-hit') : ''}`}
                style={{ '--heat': heatColor(heat[c]) }}
              >{c}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
