import { useEffect, useState } from 'react';
import './preview.css';

// Scripted demo: problems typed digit by digit, auto-submitting; one miss shakes and shows the answer.
const SCRIPT = [
  { q: '7 × 8', a: '56', ms: '1.2s' },
  { q: '2^10', a: '1024', ms: '0.9s' },
  { q: '15% of 80', a: '12', typed: '14' },
  { q: '12 × 12', a: '144', ms: '1.4s' },
  { q: '81 ÷ 9', a: '9', ms: '0.6s' },
];
const PIPS0 = ['0.8s', '1.1s', '0.7s'];

function buildFrames() {
  const frames = [];
  let pips = [...PIPS0];
  let score = 3;
  let last = null;
  SCRIPT.forEach((p, k) => {
    const typed = p.typed ?? p.a;
    const base = { k, p, pips, score, last };
    frames.push({ ...base, typed: '', dur: k ? 420 : 700 });
    for (let i = 1; i < typed.length; i++) frames.push({ ...base, typed: typed.slice(0, i), dur: 190 });
    if (p.typed) {
      frames.push({ ...base, typed, dur: 230 });
      pips = [...pips, '✕'];
      frames.push({ ...base, typed, wrong: true, pips, dur: 1400 });
      last = null;
    } else {
      score += 1;
      pips = [...pips, p.ms];
      last = p;
    }
  });
  frames.push({ k: SCRIPT.length, p: SCRIPT[0], typed: '', pips, score, last, dur: 900, end: true });
  return frames;
}
const FRAMES = buildFrames();
const CYCLE = FRAMES.reduce((t, f) => t + f.dur, 0);
const STILL = FRAMES.findIndex((f) => f.k === 1 && f.typed === '10');

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Q({ q }) {
  const [base, exp] = q.split('^');
  return <>{base}{exp !== undefined && <sup>{exp}</sup>}</>;
}

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [i, setI] = useState(reduced ? STILL : 0);
  const [loop, setLoop] = useState(0);

  useEffect(() => {
    if (!active || reduced) return undefined;
    const t = setTimeout(() => {
      const next = (i + 1) % FRAMES.length;
      if (next === 0) setLoop((l) => l + 1);
      setI(next);
    }, FRAMES[i].dur);
    return () => clearTimeout(t);
  }, [active, reduced, i]);

  const f = FRAMES[i];
  const show = f.end ? null : f.p;
  return (
    <div className={`pv-mm-root${active && !reduced ? '' : ' pv-mm-paused'}${f.wrong ? ' pv-mm-bad' : ''}`}>
      <div className="pv-mm-top">
        <span className="pv-mm-tag">mixed</span>
        <span className="pv-mm-timer"><i key={loop} style={{ animationDuration: `${CYCLE}ms` }} /></span>
        <span className="pv-mm-score"><b>{f.score}</b> correct</span>
      </div>

      <div className="pv-mm-center">
        {show && (
          <>
            <div key={f.k} className="pv-mm-problem"><Q q={show.q} /> <span className="pv-mm-eq">=</span></div>
            <div key={`a${f.k}`} className={`pv-mm-answer${f.wrong ? ' bad' : ''}`}>
              <span className="pv-mm-typed">{f.typed}</span>
              {!f.wrong && <i className="pv-mm-caret" />}
              {!f.typed && <span className="pv-mm-ph">?</span>}
            </div>
          </>
        )}
        <div className="pv-mm-fb">
          {f.wrong && <span key="w" className="bad">it's <b>{show.a}</b></span>}
          {!f.wrong && f.last && (
            <span key={f.last.q} className="ok"><Q q={f.last.q} /> = <b>{f.last.a}</b> · {f.last.ms}</span>
          )}
        </div>
      </div>

      <div className="pv-mm-strip">
        {f.pips.slice(-7).map((p, n, arr) => (
          <span key={`${f.pips.length - arr.length + n}`} className={`pv-mm-pip${p === '✕' ? ' bad' : ''}`}>{p}</span>
        ))}
      </div>
    </div>
  );
}
