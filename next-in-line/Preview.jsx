import { useEffect, useState } from 'react';
import './preview.css';

const PUZZLES = [
  { tier: 2, kind: 'numbers', terms: [1, 3, 7, 15, 31], answer: '63', gained: 360, explanation: 'each term = previous × 2 + 1' },
  { tier: 1, kind: 'letters', terms: ['B', 'E', 'H', 'K', 'N'], answer: 'Q', gained: 200, explanation: 'skip forward 3 letters each time' },
  { tier: 2, kind: 'numbers', terms: [2, 3, 5, 8, 12], answer: '17', gained: 395, explanation: 'the gap grows by 1: +1, +2, +3, +4 → +5' },
];
const TIER_NAME = { 1: 'easy', 2: 'medium', 3: 'hard' };
const RING = 2 * Math.PI * 26;

/** Scripted frames: sequence slides in, "?" pulses, the answer is typed, then the green pop and the rule. */
function buildFrames() {
  const frames = [];
  PUZZLES.forEach((p, k) => {
    frames.push({ k, typed: '', phase: 'play', secs: 24, dur: 1150 });
    for (let i = 1; i <= p.answer.length; i++) frames.push({ k, typed: p.answer.slice(0, i), phase: 'play', secs: 23 - i, dur: i === p.answer.length ? 320 : 230 });
    frames.push({ k, typed: p.answer, phase: 'reveal', secs: 22 - p.answer.length, dur: 1750 });
  });
  return frames;
}
const FRAMES = buildFrames();
const STILL = FRAMES.findIndex((f) => f.k === 0 && f.phase === 'reveal');

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [i, setI] = useState(reduced ? STILL : 0);

  useEffect(() => {
    if (!active || reduced) return undefined;
    const t = setTimeout(() => setI((n) => (n + 1) % FRAMES.length), FRAMES[i].dur);
    return () => clearTimeout(t);
  }, [active, reduced, i]);

  const f = FRAMES[i];
  const p = PUZZLES[f.k];
  const reveal = f.phase === 'reveal';
  const qCls = `pv-nil-q${f.typed ? ' typed' : ''}${reveal ? ' ok' : ' live'}`;

  return (
    <div className={`pv-nil-root${reveal ? ' reveal' : ''}${active && !reduced ? '' : ' pv-nil-paused'}`}>
      <div className="pv-nil-top">
        <span className={`pv-nil-tier t${p.tier}`}>{TIER_NAME[p.tier]}</span>
        <span className="pv-nil-timer">
          <svg viewBox="0 0 60 60">
            <circle className="pv-nil-ring-bg" cx="30" cy="30" r="26" />
            <circle key={f.k} className="pv-nil-ring" cx="30" cy="30" r="26" strokeDasharray={RING} style={{ '--ring': RING }} />
          </svg>
          <span>{f.secs}</span>
        </span>
        <span className="pv-nil-kind">{p.kind}</span>
      </div>

      <div className="pv-nil-row" key={f.k}>
        {p.terms.map((t, n) => <Tile key={n} value={t} n={n} />)}
        <Tile n={p.terms.length} value={f.typed || '?'} className={qCls} />
      </div>

      <div className="pv-nil-caption" key={`${f.k}${f.phase}`}>
        {reveal ? (
          <>
            <div className="pv-nil-verdict">Correct <b>+{p.gained}</b></div>
            <div className="pv-nil-explain">{p.explanation}</div>
          </>
        ) : <span className="pv-nil-prompt">What comes next?</span>}
      </div>
    </div>
  );
}

function Tile({ value, n, className = '' }) {
  const s = String(value);
  return <div className={`pv-nil-tile${s.length > 2 ? ' lg' : ''} ${className}`} style={{ animationDelay: `${n * 90}ms` }}>{s}</div>;
}
