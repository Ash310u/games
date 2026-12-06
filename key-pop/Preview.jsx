import { useEffect, useState } from 'react';
import './preview.css';

// Scripted round. Times in ms from the start of the loop; positions in % of the field.
const APPROACH = 1300;
const TARGETS = [
  { letter: 'a', x: 24, y: 62, spawn: 150, end: 1360, grade: 'PERFECT' },
  { letter: 's', x: 68, y: 50, spawn: 650, end: 1840, grade: 'PERFECT' },
  { letter: 'j', x: 40, y: 68, spawn: 1550, end: 2420, grade: 'GOOD' },
  { letter: 'd', x: 78, y: 66, spawn: 2450, end: 3640, grade: 'PERFECT' },
  { letter: 'f', x: 38, y: 42, spawn: 3250, end: 4480, grade: 'PERFECT' },
  { letter: 'k', x: 66, y: 62, spawn: 4250, end: 4250 + APPROACH, grade: 'MISS' },
  { letter: 'l', x: 24, y: 60, spawn: 5150, end: 6300, grade: 'PERFECT' },
];
const LOOP = 7600;
const START_COMBO = 6;
const START_SCORE = 4200;
const POINTS = { PERFECT: 300, GOOD: 150 };
const multFor = (combo) => Math.min(8, 1 + Math.floor(combo / 8));

// Every moment where the picture changes; the view is derived from how many have passed.
const TIMES = [...new Set([
  ...TARGETS.flatMap((t) => [t.spawn, t.end, t.end + (t.grade === 'MISS' ? 780 : 540), t.end + 820]),
  LOOP - 450, LOOP,
])].sort((a, b) => a - b);

// Spark offsets for the hit burst (in cqw).
const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 + (i % 2 ? 0.25 : -0.1);
  const d = 15 + (i % 3) * 3.5;
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, s: i % 3 === 0 ? 2.1 : 1.45 };
});

function viewAt(now) {
  let combo = START_COMBO;
  let score = START_SCORE;
  const targets = [];
  const fx = [];
  for (const [i, t] of TARGETS.entries()) {
    if (now < t.spawn) continue;
    const ended = now >= t.end;
    if (ended) {
      if (t.grade === 'MISS') combo = 0;
      else { combo += 1; score += POINTS[t.grade] * multFor(combo); }
    }
    const gone = now >= t.end + (t.grade === 'MISS' ? 780 : 540);
    if (!gone) targets.push({ ...t, id: i, state: ended ? (t.grade === 'MISS' ? 'miss' : 'hit') : 'live' });
    if (ended && now < t.end + 820) {
      fx.push({ id: i, x: t.x, y: t.y, grade: t.grade, pts: t.grade === 'MISS' ? 0 : POINTS[t.grade] * multFor(combo) });
    }
  }
  return { targets, fx, combo, score, mult: multFor(combo), fading: now >= LOOP - 450 };
}

// Reduced motion: one hit just landed, one ring closing, a ×2 multiplier.
const STATIC_NOW = 2200;

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [{ k, cycle }, setT] = useState({ k: 0, cycle: 0 });

  useEffect(() => {
    if (!active || reduced) return undefined;
    const prev = k === 0 ? 0 : TIMES[k - 1];
    const id = setTimeout(() => {
      setT(({ k: cur, cycle: c }) => (cur + 1 >= TIMES.length ? { k: 0, cycle: c + 1 } : { k: cur + 1, cycle: c }));
    }, TIMES[k] - prev);
    return () => clearTimeout(id);
  }, [active, reduced, k]);

  const now = reduced ? STATIC_NOW : k === 0 ? -1 : TIMES[k - 1];
  const v = viewAt(now);

  return (
    <div className={`pv-kp-root${active ? '' : ' pv-kp-paused'}${v.fading ? ' pv-kp-fading' : ''}`}>
      <div className="pv-kp-field" key={cycle}>
        {v.mult > 1 && <div className="pv-kp-mult" key={`m${v.mult}`}>×{v.mult}</div>}

        {v.targets.map((t) => (
          <div key={t.id} className="pv-kp-target" data-state={t.state}
            style={{ left: `${t.x}%`, top: `${t.y}%`, '--approach': `${APPROACH}ms`, '--rs': t.state === 'live' ? 1.5 : 1 }}>
            <div className="pv-kp-ring" />
            <div className="pv-kp-cap"><span>{t.letter.toUpperCase()}</span></div>
            {t.state === 'miss' && (
              <svg className="pv-kp-crack" viewBox="0 0 72 72" aria-hidden="true">
                <path d="M14 8 L30 30 L22 40 L40 52 L34 66 M30 30 L48 24 L58 12 M40 52 L58 56" />
              </svg>
            )}
          </div>
        ))}

        {v.fx.map((f) => (
          <div key={f.id} className="pv-kp-fx" style={{ left: `${f.x}%`, top: `${f.y}%` }}>
            {f.grade !== 'MISS' && (
              <div className="pv-kp-burst">
                {SPARKS.map((s, i) => (
                  <i key={i} style={{ '--dx': `${s.dx}cqw`, '--dy': `${s.dy}cqw`, width: `${s.s}cqw`, height: `${s.s}cqw` }} />
                ))}
              </div>
            )}
            <div className={`pv-kp-label pv-kp-${f.grade.toLowerCase()}`}>
              <b>{f.grade}</b>
              {f.pts ? <span>+{f.pts}</span> : null}
            </div>
          </div>
        ))}
      </div>

      <div className="pv-kp-hud">
        <div className="pv-kp-stat"><small>score</small><b className="acc">{v.score.toLocaleString('en-US')}</b></div>
        <div className="pv-kp-stat" key={`c${v.mult}`} data-bump={v.mult > 1 || undefined}>
          <small>combo</small><b>{v.mult > 1 ? <>{v.combo} <em>×{v.mult}</em></> : v.combo}</b>
        </div>
      </div>
    </div>
  );
}
