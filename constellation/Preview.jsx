import { useEffect, useState } from 'react';
import './preview.css';

// Sky in viewBox units (16:10, same as the card).
const VW = 160;
const VH = 100;

const LAYOUTS = [
  {
    name: 'The Paper Boat',
    stars: [[28, 58, 'f'], [50, 67, 'j'], [73, 55, 'a'], [93, 41, 'l'], [120, 31, 's'], [135, 57, 'k']],
  },
  {
    name: "Lyra's Comb",
    stars: [[34, 38, 'd'], [57, 30, 'k'], [79, 46, 'h'], [101, 63, 'e'], [127, 52, 'r'], [117, 29, 'u']],
  },
];

// Faint background stars, deterministic so the sky is stable.
const SKY = Array.from({ length: 46 }, (_, i) => {
  const r = (n) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return { x: r(1) * VW, y: r(2) * VH, r: 0.25 + r(3) * 0.45, o: 0.15 + r(4) * 0.5, d: -r(5) * 5, t: 2.2 + r(6) * 3.5 };
});

const N = 6;
const STEPS = [
  { ph: 'memorise', p: 0, dur: 2500 },
  { ph: 'recall', p: 0, dur: 850 },
  ...Array.from({ length: N }, (_, i) => ({ ph: 'recall', p: i + 1, dur: 430 })),
  { ph: 'cleared', p: N, dur: 2400 },
  { ph: 'out', p: N, dur: 550 },
];
const STATIC = { ph: 'cleared', p: N };

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [{ s, cycle }, setT] = useState({ s: 0, cycle: 0 });

  useEffect(() => {
    if (!active || reduced) return undefined;
    const id = setTimeout(() => {
      setT(({ s: cur, cycle: c }) => (cur + 1 >= STEPS.length ? { s: 0, cycle: c + 1 } : { s: cur + 1, cycle: c }));
    }, STEPS[s].dur);
    return () => clearTimeout(id);
  }, [active, reduced, s]);

  const { ph, p } = reduced ? STATIC : STEPS[s];
  const layout = LAYOUTS[cycle % LAYOUTS.length];
  const stars = layout.stars;
  const lines = [];
  for (let i = 1; i < p; i++) lines.push([stars[i - 1], stars[i], i]);

  return (
    <div className={`pv-cs-root pv-cs-${ph}${active ? '' : ' pv-cs-paused'}${reduced ? ' pv-cs-static' : ''}`}>
      <svg className="pv-cs-svg" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="pv-cs-halo">
            <stop offset="0%" stopColor="#c7d2fe" stopOpacity=".6" />
            <stop offset="45%" stopColor="#818cf8" stopOpacity=".2" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
          </radialGradient>
          <filter id="pv-cs-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="0.9" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g className="pv-cs-sky">
          {SKY.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.r}
              style={{ '--o': d.o, animationDelay: `${d.d}s`, animationDuration: `${d.t}s` }} />
          ))}
        </g>
        <g className="pv-cs-scene" key={cycle}>
          <g className="pv-cs-lines" filter="url(#pv-cs-glow)">
            {lines.map(([a, b, i]) => (
              <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} pathLength="1" />
            ))}
          </g>
          {stars.map(([x, y, letter], i) => {
            const done = i < p;
            const showNum = ph === 'memorise' || done;
            const showTag = ph === 'recall' && !done;
            const next = ph === 'recall' && i === p;
            return (
              <g key={i} className={`pv-cs-star${done ? ' done' : ''}${next ? ' next' : ''}`}
                transform={`translate(${x} ${y})`} style={{ '--i': i }}>
                <circle className="pv-cs-halo" r="7" />
                <circle className="pv-cs-core" r="1.7" />
                <text className={`pv-cs-num${showNum ? ' on' : ''}${ph === 'memorise' ? ' big' : ''}`} y={ph === 'memorise' ? -5 : -4.2}>
                  {i + 1}
                </text>
                <g className={`pv-cs-tag${showTag ? ' on' : ''}`} transform="translate(3.6 2)">
                  <rect width="8" height="7" rx="2.2" />
                  <text x="4" y="5.1">{letter.toUpperCase()}</text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      <div className="pv-cs-banner">
        {ph === 'memorise' && (
          <>
            <span className="pv-cs-label">Memorise {N} stars</span>
            <div className="pv-cs-bar"><i key={cycle} /></div>
          </>
        )}
        {ph === 'recall' && (
          <span className="pv-cs-label">Connect in order · next <b>{Math.min(N, p + 1)}</b></span>
        )}
      </div>

      {(ph === 'cleared' || ph === 'out') && (
        <div className="pv-cs-named" key={`n${cycle}`}>
          <span>you charted</span>
          <b>{layout.name}</b>
        </div>
      )}
    </div>
  );
}
