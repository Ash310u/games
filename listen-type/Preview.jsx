import { useEffect, useState } from 'react';
import './preview.css';

// Scripted loop: sentence is spoken (waveform), the player types it with one slip, then the diff.
const TYPED = 'the build past on the third try';
const DIFF = [['ok', 'The'], ['ok', 'build'], ['sub', 'passed', 'past'], ['ok', 'on'], ['ok', 'the'], ['ok', 'third'], ['ok', 'try.']];
const STEPS = [
  [0, 'speak'],
  [1900, 'type'],
  [4700, 'result'],
  [7900, 'fade'],
];
const LOOP = 8400;
const BARS = 13;

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [phase, setPhase] = useState(() => (reduced() ? 'result' : 'speak'));

  useEffect(() => {
    if (!active || reduced()) return undefined;
    let timers = [];
    const run = () => {
      timers = STEPS.map(([at, p]) => setTimeout(() => setPhase(p), at));
      timers.push(setTimeout(run, LOOP));
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, [active]);

  const result = phase === 'result' || phase === 'fade';
  return (
    <div className={`pv-lt-root is-${phase}`}>
      <div className="pv-lt-top">
        <span className="pv-lt-tag">short</span>
        <span className="pv-lt-pips">
          {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 2 ? 'good' : i === 2 ? (result ? 'mid' : 'now') : ''} />)}
        </span>
      </div>

      <div className="pv-lt-main">
        {!result ? (
          <>
            <div className={`pv-lt-speaker ${phase === 'speak' ? 'on' : ''}`}>
              <div className="pv-lt-orb">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4.5v-15L8 9H4Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Zm-2.5-8.7v2.1a7 7 0 0 1 0 13.2v2.1a9 9 0 0 0 0-17.4Z" /></svg>
              </div>
              <div className="pv-lt-wave">
                {Array.from({ length: BARS }, (_, i) => <i key={i} style={{ '--i': i, '--h': 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + 0.6)) }} />)}
              </div>
            </div>
            <div className="pv-lt-status">{phase === 'speak' ? 'listening…' : 'type what you heard'}</div>
            <div className="pv-lt-typed">
              <span className={`pv-lt-text ${phase === 'type' ? 'go' : ''}`} style={{ '--n': TYPED.length }}>{TYPED}</span>
              <span className="pv-lt-caret" />
            </div>
          </>
        ) : (
          <>
            <div className="pv-lt-acc"><b>86%</b><span>nearly · 6/7 words</span></div>
            <div className="pv-lt-diff">
              {DIFF.map(([t, w, typed], i) => (
                <span key={i} className={`pv-lt-w ${t}`} style={{ '--d': `${i * 70}ms` }}>
                  {t === 'sub' ? <><em>{w}</em><s>{typed}</s></> : w}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
