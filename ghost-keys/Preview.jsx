import { useEffect, useRef, useState } from 'react';
import './preview.css';

// Scripted demo: word flashes up, bar drains, word ghosts out, the answer is typed back, green flash.
const WORDS = [
  { w: 'ghost', ms: 1100 },
  { w: 'memory', ms: 1000 },
  { w: 'vanished', ms: 900 },
];
const CHAR_MS = 95;

function buildScript() {
  const out = []; // [delayMs, patch]
  WORDS.forEach(({ w, ms }, i) => {
    out.push([i ? 900 : 400, { i, phase: 'show', n: 0 }]);
    out.push([ms, { phase: 'input' }]);
    for (let n = 1; n <= w.length; n++) out.push([n === 1 ? 520 : CHAR_MS + ((n * 37) % 3) * 18, { n }]);
    out.push([260, { phase: 'right', correct: i + 1 }]);
  });
  out.push([1100, { phase: 'fade' }]);
  return out;
}
const SCRIPT = buildScript();
const START = { i: 0, phase: 'idle', n: 0, correct: 0 };
const STILL = { i: 1, phase: 'show', n: 0, correct: 1 };

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Same idea as the game's sizeFor(): longer words get a smaller font.
const sizeFor = (w) => `min(26cqh, ${(118 / Math.max(5.5, w.length)).toFixed(2)}cqw)`;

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

  const { i, phase, n, correct } = s;
  const { w, ms } = WORDS[i];
  const level = 2 + Math.floor(correct / 3);
  const status = { show: 'memorise…', input: 'type it from memory', right: 'remembered', fade: 'remembered' }[phase] ?? 'memorise…';
  const done = phase === 'right' || phase === 'fade';

  return (
    <div className={`pv-gk-root is-${phase}`}>
      <div className="pv-gk-board">
        <div className="pv-gk-top">
          <span className="pv-gk-lvl">level {level}</span>
          <span className="pv-gk-pips">
            {[0, 1, 2].map((k) => <i key={k} className={correct === 3 || k < correct % 3 ? 'on' : ''} />)}
          </span>
          <span className="pv-gk-ms">{ms}ms</span>
        </div>

        <div className="pv-gk-slot" style={{ '--pv-gk-size': sizeFor(w) }}>
          {phase !== 'idle' && (
            <div key={`w${i}`} className={`pv-gk-word ${phase === 'show' ? 'in' : 'out'}`}>{w}</div>
          )}
          {(phase === 'input' || done) && (
            <div key={`t${i}${done}`} className={`pv-gk-typed ${done ? 'ok' : ''}`}>
              <span>{done ? w : w.slice(0, n)}</span>
              {phase === 'input' && <span className={`pv-gk-caret ${n ? '' : 'is-idle'}`} />}
            </div>
          )}
          {done && <div key={`g${i}`} className="pv-gk-gain">+{w.length * 4}{correct === 3 && <em>level {level}</em>}</div>}
        </div>

        <div className="pv-gk-bar">
          {phase === 'show' && <i key={i} style={{ animationDuration: `${ms}ms` }} />}
        </div>
        <div className="pv-gk-status">{status}</div>
      </div>
    </div>
  );
}
