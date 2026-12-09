import { useEffect, useRef, useState } from 'react';
import { useRaf, sfx } from '../../kit/index.js';
import { W, H } from '../puzzle.js';
import { scoreCount } from '../score.js';
import { useKey } from '../keys.js';

const PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];

/** Dots flash, then the player types how many there were. */
export default function Count({ spec, onResult, done }) {
  const [phase, setPhase] = useState('wait'); // wait > show > ask
  const [left, setLeft] = useState(3);
  const [value, setValue] = useState('');
  const [, redraw] = useState(0);
  const dots = useRef(spec.dots.map((p) => ({ ...p })));

  useEffect(() => {
    if (phase !== 'wait') return undefined;
    if (left === 0) { setPhase('show'); return undefined; }
    sfx.step();
    const t = setTimeout(() => setLeft((n) => n - 1), 480);
    return () => clearTimeout(t);
  }, [phase, left]);

  useEffect(() => {
    if (phase !== 'show') return undefined;
    const t = setTimeout(() => setPhase('ask'), spec.showMs);
    return () => clearTimeout(t);
  }, [phase, spec.showMs]);

  useRaf((dt) => {
    for (const p of dots.current) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 10 || p.x > W - 10) { p.vx = -p.vx; p.x = Math.min(W - 10, Math.max(10, p.x)); }
      if (p.y < 10 || p.y > H - 10) { p.vy = -p.vy; p.y = Math.min(H - 10, Math.max(10, p.y)); }
    }
    redraw((n) => n + 1);
  }, phase === 'show' && spec.drift);

  const press = (k) => {
    if (phase !== 'ask' || done) return;
    if (k === 'OK') {
      if (!value) return;
      onResult(scoreCount(spec, Number(value)));
    } else if (k === '⌫') {
      setValue((v) => v.slice(0, -1));
    } else if (value.length < 3) {
      sfx.tick();
      setValue((v) => (v === '0' ? k : v + k));
    }
  };

  useKey((e) => {
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); }
    else if (e.key === 'Enter') { e.preventDefault(); press('OK'); }
  }, phase === 'ask' && !done);

  const showDots = phase === 'show' || done;
  return (
    <>
      <div className="gch-stage">
        <svg viewBox={`0 0 ${W} ${H}`}>
          {phase === 'wait' && <text className="gch-big" x={W / 2} y={H / 2 + 34} textAnchor="middle">{left || ''}</text>}
          {showDots && dots.current.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="7" className="gch-ink-fill" />)}
          {phase === 'ask' && !done && (
            <g>
              <text className="gch-note" x={W / 2} y={H / 2 - 46} textAnchor="middle">how many dots?</text>
              <rect className="gch-box" x={W / 2 - 80} y={H / 2 - 30} width="160" height="76" rx="8" />
              <text className="gch-big gch-answer" x={W / 2} y={H / 2 + 28} textAnchor="middle">{value || '?'}</text>
            </g>
          )}
        </svg>
      </div>
      {phase === 'ask' && !done && (
        <div className="gch-under">
          <div className="gch-pad">
            {PAD.map((k) => (
              <button key={k} type="button" className={k === 'OK' ? 'ok' : ''} onClick={(e) => { e.currentTarget.blur(); press(k); }}>{k}</button>
            ))}
          </div>
          <p className="gch-hint gch-keys">type a number, then Enter</p>
        </div>
      )}
    </>
  );
}
