import { useEffect, useRef, useState } from 'react';
import './preview.css';

// Scripted 2-back dual run. Each step: square + letter; matches get pressed and turn green.
const N = 2;
const STEPS = [
  { pos: 0, letter: 'T' },
  { pos: 4, letter: 'K' },
  { pos: 0, letter: 'R' }, // A: same square as step 1
  { pos: 8, letter: 'K' }, // L: same letter as step 2
  { pos: 0, letter: 'C' }, // A
  { pos: 6, letter: 'K' }, // L
  { pos: 2, letter: 'C' }, // L
  { pos: 1, letter: 'S' },
].map((s, i, all) => ({
  ...s,
  a: i >= N && all[i - N].pos === s.pos,
  l: i >= N && all[i - N].letter === s.letter,
}));
const LIT = 520, PRESS = 760, STEP = 1050, FADE = 600;

const START = { i: -1, lit: false, a: false, l: false, fade: false };
const STILL = { i: 2, lit: true, a: true, l: false, fade: false };
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [s, setS] = useState(() => (reduced() ? STILL : START));
  const step = useRef(0);

  useEffect(() => {
    if (!active || reduced()) return undefined;
    const timers = [];
    const at = (fn, ms) => timers.push(setTimeout(fn, ms));
    const run = () => {
      const i = step.current;
      if (i >= STEPS.length) {
        setS((p) => ({ ...p, fade: true, lit: false }));
        at(() => { step.current = 0; setS(START); at(run, 350); }, FADE);
        return;
      }
      setS({ i, lit: true, a: false, l: false, fade: false });
      at(() => setS((p) => ({ ...p, lit: false })), LIT);
      if (STEPS[i].a || STEPS[i].l) at(() => setS((p) => ({ ...p, a: STEPS[i].a, l: STEPS[i].l })), PRESS - 360);
      at(() => { step.current = i + 1; run(); }, STEP);
    };
    at(run, 300);
    return () => timers.forEach(clearTimeout);
  }, [active]);

  const cur = STEPS[s.i];
  return (
    <div className={`pv-nb-root ${s.fade ? 'is-fade' : ''}`}>
      <div className="pv-nb-top">
        <span className="pv-nb-label">2-back</span>
        <span className="pv-nb-dots">
          {STEPS.map((t, i) => (
            <i key={i} className={i === s.i ? 'now' : i < s.i ? (t.a || t.l ? 'hit' : 'ok') : ''} />
          ))}
        </span>
      </div>
      <div className="pv-nb-play">
        <Cap k="A" on={s.a} />
        <div className="pv-nb-board">
          {Array.from({ length: 9 }, (_, c) => {
            const here = cur && cur.pos === c;
            const cls = [here && s.lit && 'is-lit', here && s.a && 'is-hit'].filter(Boolean).join(' ');
            return <span key={c} className={`pv-nb-cell ${cls}`}>{here && s.lit && <b key={s.i}>{cur.letter}</b>}</span>;
          })}
        </div>
        <Cap k="L" on={s.l} />
      </div>
    </div>
  );
}

function Cap({ k, on }) {
  return (
    <span className={`pv-nb-cap ${on ? 'is-hit' : ''}`}>
      <span className="pv-nb-key"><b>{k}</b></span>
      <em>{on ? 'match!' : k === 'A' ? 'position' : 'letter'}</em>
    </span>
  );
}
