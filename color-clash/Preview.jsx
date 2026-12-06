import { useEffect, useRef, useState } from 'react';
import { COLORS } from './colors.js';
import './preview.css';

// Scripted prompts: the answer is the ink, except when the pill says TYPE THE WORD.
const PROMPTS = [
  { word: 'blue', ink: 'red', rule: 'ink' },
  { word: 'green', ink: 'purple', rule: 'ink' },
  { word: 'yellow', ink: 'pink', rule: 'word' },
  { word: 'orange', ink: 'blue', rule: 'ink', tile: 'green', rot: -4 },
  { word: 'pink', ink: 'green', rule: 'ink' },
];
const answer = (p) => (p.rule === 'ink' ? p.ink : p.word);
const STREAK0 = 7;

/** Precomputed snapshots: [delay before this frame (ms), state]. */
function buildFrames() {
  const frames = [];
  let streak = STREAK0;
  PROMPTS.forEach((p, i) => {
    const a = answer(p);
    frames.push([i === 0 ? 300 : 430, { i, typed: '', good: false, streak, pts: 0 }]);
    for (let k = 1; k <= a.length; k++) {
      frames.push([k === 1 ? 420 : 80 + ((k * 37) % 45), { i, typed: a.slice(0, k), good: k === a.length, streak: k === a.length ? streak + 1 : streak, pts: 90 + ((i * 53) % 60) }]);
    }
    streak++;
  });
  frames.push([900, null]); // hold, then loop
  return frames;
}
const FRAMES = buildFrames();
const CYCLE = FRAMES.reduce((t, [d]) => t + d, 0);
const STATIC = { i: 0, typed: 'red', good: true, streak: STREAK0 + 1, pts: 120 };

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [still] = useState(reducedMotion);
  const [st, setSt] = useState({ f: 0, loop: 0 });
  const timer = useRef(0);

  useEffect(() => {
    if (!active || still) return undefined;
    let { f, loop } = st;
    const tick = () => {
      f++;
      if (f >= FRAMES.length) { f = 0; loop++; }
      setSt({ f, loop });
      timer.current = setTimeout(tick, FRAMES[(f + 1) % FRAMES.length][0]);
    };
    timer.current = setTimeout(tick, FRAMES[(f + 1) % FRAMES.length][0]);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, still]);

  let s = FRAMES[st.f][1];
  if (!s) s = FRAMES[st.f - 1][1]; // hold frame
  if (still) s = STATIC;
  const p = PROMPTS[s.i];
  const prev = s.i > 0 && !s.typed ? PROMPTS[s.i - 1] : null;
  const ink = p.rule === 'ink';

  return (
    <div className={`pv-cc-root ${active && !still ? '' : 'is-paused'}`}>
      <div className="pv-cc-timer">
        <i key={st.loop} style={{ animationDuration: `${CYCLE}ms` }} />
      </div>
      {s.good && <div key={`f${st.loop}-${s.i}`} className="pv-cc-flash" />}

      <div className="pv-cc-streak">
        <span>streak</span>
        <b key={s.streak}>{s.streak}</b>
      </div>

      <div className="pv-cc-rulerow">
        <div key={p.rule} className={`pv-cc-rule ${p.rule}`}>
          <span className="pv-cc-icon">{ink ? <Drop /> : 'Aa'}</span>
          TYPE THE {ink ? 'INK' : 'WORD'}
        </div>
      </div>

      <div className="pv-cc-arena">
        {prev && <Card key={`o${st.loop}-${s.i - 1}`} p={prev} out />}
        <Card key={`c${st.loop}-${s.i}`} p={p} />
        {s.good && <div key={`p${st.loop}-${s.i}`} className="pv-cc-pop">+{s.pts}</div>}
      </div>

      <div className="pv-cc-answerrow">
        <div key={s.good ? `g${st.loop}-${s.i}` : 'n'} className={`pv-cc-answer ${s.good ? 'good' : ''}`}>
          <span>{s.typed}</span>
          {!s.good && <i className="pv-cc-caret" />}
        </div>
      </div>
    </div>
  );
}

function Card({ p, out = false }) {
  const tile = p.tile ? COLORS[p.tile] : null;
  return (
    <div className={`pv-cc-slot ${out ? 'out' : 'in'}`} style={{ '--r': `${p.rot ?? 0}deg` }}>
      <div className={`pv-cc-card ${tile ? 'tinted' : ''}`} style={{ '--ink': COLORS[p.ink], '--tile': tile ?? undefined }}>
        {p.word.toUpperCase()}
      </div>
    </div>
  );
}

function Drop() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5c-.4 0-.7.2-.9.5C9 6.2 5.5 10.6 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.6 15 6.2 12.9 3c-.2-.3-.5-.5-.9-.5z" /></svg>
  );
}
