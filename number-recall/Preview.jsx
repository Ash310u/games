import { useEffect, useRef, useState } from 'react';
import './preview.css';

// Scripted demo: memorize 6 digits → type them back → correct; then 7 digits → one slip → correction shown.
const ROUNDS = [
  { seq: '583921', typed: '583921' },
  { seq: '4709268', typed: '4709628' },
];
const SHOW_MS = 1700, KEY_MS = 190;

function buildScript() {
  const out = []; // [delayMs, patch]
  ROUNDS.forEach(({ seq, typed }, r) => {
    out.push([r ? 1000 : 350, { round: r, phase: 'show', typed: '' }]);
    out.push([SHOW_MS, { phase: 'input' }]);
    for (let i = 1; i <= typed.length; i++) out.push([i === 1 ? 420 : KEY_MS, { typed: typed.slice(0, i) }]);
    out.push([220, { phase: typed === seq ? 'good' : 'bad' }]);
  });
  out.push([2300, { phase: 'fade' }]);
  out.push([450, null]);
  return out;
}
const SCRIPT = buildScript();
const START = { round: 0, phase: 'ready', typed: '' };
const STILL = { round: 0, phase: 'show', typed: '' };

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Row({ chars, n, marks, tone, caret = -1 }) {
  const groups = [];
  for (let i = 0; i < n; i += 3) groups.push(i);
  return (
    <div className={`pv-nr-row is-${tone}`}>
      {groups.map((g) => (
        <span className="pv-nr-group" key={g}>
          {Array.from({ length: Math.min(3, n - g) }, (_, j) => {
            const i = g + j, c = chars[i] ?? '';
            return (
              <span key={i} className={`pv-nr-box ${c ? 'is-filled' : ''} ${marks?.[i] ? `is-${marks[i]}` : ''} ${i === caret ? 'is-caret' : ''}`} style={{ animationDelay: `${i * 40}ms` }}>
                {c && <b key={c}>{c}</b>}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

export default function Preview({ active }) {
  const [s, setS] = useState(() => (reduced() ? STILL : START));
  const idx = useRef(0);

  useEffect(() => {
    if (!active || reduced()) return undefined;
    let timer = 0;
    const tick = () => {
      const [delay, patch] = SCRIPT[idx.current];
      timer = setTimeout(() => {
        idx.current = (idx.current + 1) % SCRIPT.length;
        setS((p) => (patch ? { ...p, ...patch } : START));
        tick();
      }, delay);
    };
    tick();
    return () => clearTimeout(timer);
  }, [active]);

  const { round, phase, typed } = s;
  const { seq } = ROUNDS[round];
  const n = seq.length;
  const marks = [...seq].map((c, i) => (typed[i] === c ? 'ok' : 'bad'));

  let label = 'Get ready…', tone = 'dim';
  if (phase === 'show') { label = 'Memorize'; tone = 'watch'; }
  else if (phase === 'input') { label = 'Type it back'; tone = 'turn'; }
  else if (phase === 'good') { label = 'Correct!'; tone = 'good'; }
  else if (phase === 'bad' || phase === 'fade') { label = 'Not quite'; tone = 'bad'; }

  let body;
  if (phase === 'show') {
    body = (
      <>
        <Row key={`s${round}`} chars={seq} n={n} tone="show" />
        <div className="pv-nr-timer"><i key={round} style={{ animationDuration: `${SHOW_MS}ms` }} /></div>
      </>
    );
  } else if (phase === 'input') body = <Row chars={typed} n={n} tone="input" caret={typed.length} />;
  else if (phase === 'good') body = <Row chars={typed} n={n} tone="good" />;
  else if (phase === 'bad' || phase === 'fade') {
    body = (
      <>
        <Row chars={typed} n={n} marks={marks} tone="yours" />
        <Row chars={seq} n={n} marks={marks.map((m) => (m === 'ok' ? 'ok' : 'fix'))} tone="correct" />
      </>
    );
  } else body = <Row chars="" n={n} tone="ready" />;

  return (
    <div className={`pv-nr-root ${phase === 'fade' ? 'is-fade' : ''}`}>
      <div className={`pv-nr-status is-${tone}`}>
        <div className="pv-nr-label" key={label}>{label}</div>
        <div className="pv-nr-pill">span {n}</div>
      </div>
      <div className="pv-nr-body">{body}</div>
    </div>
  );
}
