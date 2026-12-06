import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MODES } from './modes.js';
import './preview.css';

// The demo types the game's own motto, two words per distortion mode.
const WORDS = ['type', 'the', 'real', 'word', 'not', 'what', 'you', 'see'];
const EXTRA = ['every', 'time', 'fast'];
const ORDER = ['mirror', 'upside', 'backwards', 'flip'];
const PER_MODE = 2;
const modeOf = (i) => ORDER[Math.floor(i / PER_MODE) % ORDER.length];
const ANCHOR = 0.4;

// One step per visible change: a letter typed, a word submitted (maybe flipping the tape), the loop fading out.
const STEPS = (() => {
  const out = [{ wi: 0, n: 0, dur: 700 }];
  WORDS.forEach((w, i) => {
    for (let n = 1; n <= w.length; n++) out.push({ wi: i, n, dur: n === w.length ? 250 : 100 });
    if (i < WORDS.length - 1) out.push({ wi: i + 1, n: 0, dur: modeOf(i + 1) !== modeOf(i) ? 850 : 230 });
  });
  out.push({ wi: WORDS.length - 1, n: WORDS[WORDS.length - 1].length, dur: 350 });
  out.push({ wi: WORDS.length - 1, n: WORDS[WORDS.length - 1].length, dur: 450, out: true });
  return out;
})();
const STATIC = { wi: 1, n: 2 };

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [{ s, cycle }, setT] = useState({ s: 0, cycle: 0 });
  const box = useRef(null);
  const strip = useRef(null);
  const caret = useRef(null);

  useEffect(() => {
    if (!active || reduced) return undefined;
    const id = setTimeout(() => {
      setT(({ s: cur, cycle: c }) => (cur + 1 >= STEPS.length ? { s: 0, cycle: c + 1 } : { s: cur + 1, cycle: c }));
    }, STEPS[s].dur);
    return () => clearTimeout(id);
  }, [active, reduced, s]);

  const step = reduced ? STATIC : STEPS[s];
  const { wi, n } = step;
  const modeKey = modeOf(wi);
  const m = MODES[modeKey];
  const seg = Math.floor(wi / PER_MODE);
  const next = MODES[modeOf((seg + 1) * PER_MODE)];
  const kind = m.word === 'rev' ? 'rev' : 'none';

  // Slide the strip so the caret stays put (monospace: letter n sits at n * width).
  useLayoutEffect(() => {
    const el = strip.current;
    const cur = el?.querySelector(`[data-i="${wi}"]`);
    if (!cur || !cur.firstChild || !box.current) return;
    const chW = cur.firstChild.offsetWidth;
    const local = kind === 'rev' ? cur.offsetWidth - n * chW : n * chW;
    const ax = Math.round(box.current.clientWidth * ANCHOR);
    el.style.transform = `translateX(${ax - (cur.offsetLeft + local)}px)`;
    caret.current.style.left = `${ax}px`;
  });

  const all = [...WORDS, ...EXTRA];
  return (
    <div className={`pv-mt-root${active ? '' : ' pv-mt-paused'}${step.out ? ' pv-mt-out' : ''}`}>
      <div className="pv-mt-hud">
        <div className="pv-mt-mode" key={`${cycle}-${seg}`}>
          <span className="pv-mt-dot" />
          {m.label}
        </div>
        <div className="pv-mt-next">next <b>{next.label}</b></div>
      </div>

      <div className="pv-mt-scene" key={cycle}>
        <div className="pv-mt-tape" ref={box}
          style={{ '--rx': `${m.rx}deg`, '--ry': `${m.ry}deg`, '--rz': `${m.rz}deg` }}>
          <div className="pv-mt-strip" ref={strip}>
            {all.map((w, i) => {
              const past = i < wi;
              const cur = i === wi;
              const cls = ['pv-mt-word', `k-${kind}`];
              if (past) cls.push('past');
              if (cur) cls.push('cur');
              if (i > wi && modeOf(i) !== modeKey) cls.push('later');
              return (
                <div key={i} className={cls.join(' ')} data-i={i}>
                  {w.split('').map((c, j) => (
                    <span key={j} className={`pv-mt-ch${past || (cur && j < n) ? ' ok' : ''}`}>{c}</span>
                  ))}
                </div>
              );
            })}
          </div>
          <div ref={caret} className="pv-mt-caret" />
        </div>
      </div>

      <div className="pv-mt-under">type the real word, not what you see</div>
    </div>
  );
}
