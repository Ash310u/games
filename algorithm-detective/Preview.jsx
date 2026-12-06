import { useEffect, useState } from 'react';
import { Tracer } from './engine/tracer.js';
import { insertionSort } from './algos/sorting.js';
import './preview.css';

// Real footage: an instrumented insertion sort on 8 items.
const FRAMES = (() => {
  const t = new Tracer({ record: true });
  const a = [5, 2, 7, 3, 8, 1, 6, 4];
  t.snap({ a: [...a], hl: [], done: [] });
  insertionSort(a, t);
  return t.frames;
})();

const TICK = 120;
const CYCLE = 78; // ticks (~9.4s)
const AT = { witness: 4, footage: 12, timing: 30, typing: 40, enter: 54, reset: 74 };
const WORD = 'inser';
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [t, setT] = useState(reduced ? 60 : 0);

  useEffect(() => {
    if (!active || reduced) return undefined;
    const id = setInterval(() => setT((x) => (x + 1) % CYCLE), TICK);
    return () => clearInterval(id);
  }, [active, reduced]);

  const shown = (k) => t >= AT[k] && t < AT.reset;
  const f = FRAMES[Math.min(FRAMES.length - 1, Math.max(0, t - AT.footage - 2))];
  const hl = new Map(f.hl);
  const typed = t < AT.typing ? '' : t >= AT.enter ? '' : WORD.slice(0, Math.min(WORD.length, Math.floor((t - AT.typing) / 2) + 1));
  const closed = t >= AT.enter && t < AT.reset;
  const pins = ['witness', 'footage', 'timing'].filter(shown);

  return (
    <div className={`pv-ad-root${active && !reduced ? '' : ' pv-ad-paused'}`}>
      <div className="pv-ad-board">
        <div className="pv-ad-cork" />
        {shown('witness') && (
          <div className="pv-ad-note n1">
            <i className="pv-ad-pin" />
            <b>1 · witness</b>
            <p>“It was fastest when the list was already sorted.”</p>
          </div>
        )}
        {shown('footage') && (
          <div className="pv-ad-note n2">
            <i className="pv-ad-pin" />
            <b>2 · footage</b>
            <div className="pv-ad-screen">
              {f.a.map((v, i) => <span key={i} className={hl.get(i) ?? ''} style={{ height: `${(v / 8) * 100}%` }} />)}
            </div>
          </div>
        )}
        {shown('timing') && (
          <div className="pv-ad-note n3">
            <i className="pv-ad-pin" />
            <b>3 · timing lab</b>
            <table>
              <tbody>
                <tr><td>1,000</td><td>516k</td><td /></tr>
                <tr><td>2,000</td><td>1.99M</td><td>×3.9</td></tr>
                <tr><td>4,000</td><td>8.01M</td><td>×4.0</td></tr>
              </tbody>
            </table>
            <em>→ QUADRATIC</em>
          </div>
        )}
        <svg className="pv-ad-string" viewBox="0 0 100 100" preserveAspectRatio="none">
          {pins.length > 1 && <path key="a" pathLength="1" d="M20 8 Q35 34 50 6" />}
          {pins.length > 2 && <path key="b" pathLength="1" d="M50 6 Q65 32 80 9" />}
        </svg>
        {closed && <div className="pv-ad-stamp">CASE CLOSED</div>}
      </div>
      <div className="pv-ad-accuse">
        {typed.length >= 3 && (
          <ul className="pv-ad-sugg">
            <li className="sel">Insertion sort</li>
          </ul>
        )}
        <span className="pv-ad-label">ACCUSE ▸</span>
        <span className="pv-ad-input">{closed ? <span className="ok">Insertion sort ✓</span> : typed}<i /></span>
        <span className="pv-ad-stars">{'★'.repeat(closed ? 3 : 5 - pins.length)}<s>{'★'.repeat(closed ? 2 : pins.length)}</s></span>
      </div>
    </div>
  );
}
