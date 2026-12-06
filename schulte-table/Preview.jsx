import { useEffect, useRef, useState } from 'react';
import './preview.css';

// A fixed scrambled 5×5 table; the demo finds 1 → 9, typing each coordinate, with one miss.
const SIZE = 5;
const CELLS = [12, 7, 21, 3, 18, 9, 24, 1, 15, 6, 19, 4, 22, 11, 25, 2, 14, 8, 17, 10, 23, 5, 20, 13, 16];
const COLS = 'ABCDE';
const FIND = 9;
const MISS_AT = 4; // before finding 5, pick a wrong cell
const MISS_CELL = 18; // holds 17

const posOf = (v) => CELLS.indexOf(v);
const coord = (i) => [COLS[i % SIZE], String(Math.floor(i / SIZE) + 1)];

function buildScript() {
  const out = []; // [delayMs, patch]
  const pickCell = (cell, hit, step) => {
    const [c, r] = coord(cell);
    out.push([200, { buf: c }]);
    out.push([170, { buf: c + r }]);
    out.push([120, hit ? { buf: '', step: step + 1, hit: cell, miss: null } : { buf: '', miss: cell, hit: null }]);
  };
  for (let k = 0; k < FIND; k++) {
    if (k === MISS_AT) pickCell(MISS_CELL, false, k);
    pickCell(posOf(k + 1), true, k);
  }
  out.push([1300, { fade: true }]);
  out.push([450, null]); // reset
  return out;
}
const SCRIPT = buildScript();
const START = { step: 0, buf: '', hit: null, miss: null, fade: false, n: 0 };
const STILL = { ...START, step: 6, buf: 'B', hit: posOf(6) };

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [s, setS] = useState(() => (reduced() ? STILL : START));
  const idx = useRef(0);

  useEffect(() => {
    if (!active || reduced()) return undefined;
    let timer = 0;
    const tick = () => {
      const [delay, patch] = SCRIPT[idx.current];
      timer = setTimeout(() => {
        idx.current = (idx.current + 1) % SCRIPT.length;
        setS((p) => (patch ? { ...p, ...patch, n: p.n + 1 } : START));
        tick();
      }, delay);
    };
    tick();
    return () => clearTimeout(timer);
  }, [active]);

  const { step, buf, hit, miss, fade, n } = s;
  const next = step + 1;
  return (
    <div className={`pv-st-root ${fade ? 'is-fade' : ''}`}>
      <div className="pv-st-head">
        <span className="pv-st-next">next <b key={next}>{next}</b></span>
        <span className="pv-st-bar"><i style={{ width: `${(step / 25) * 100}%` }} /></span>
        <span className={`pv-st-buf ${buf ? 'on' : ''}`}>{(buf + '__').slice(0, 2)}</span>
      </div>
      <div className="pv-st-board">
        <div className="pv-st-axis pv-st-cols">{[...COLS].map((c) => <span key={c} className={buf[0] === c ? 'on' : ''}>{c}</span>)}</div>
        <div className="pv-st-axis pv-st-rows">{[1, 2, 3, 4, 5].map((r) => <span key={r} className={buf[1] === String(r) ? 'on' : ''}>{r}</span>)}</div>
        <div className="pv-st-grid">
          {CELLS.map((v, i) => (
            <span key={i} className={`pv-st-cell ${v <= step ? 'is-found' : ''} ${i === 12 ? 'is-center' : ''}`}>
              <b>{v}</b>
              {hit === i && <i key={`h${n}`} className="pv-st-ping" />}
              {miss === i && <i key={`m${n}`} className="pv-st-miss" />}
            </span>
          ))}
          <em className="pv-st-fix" />
        </div>
      </div>
    </div>
  );
}
