import { useEffect, useRef, useState } from 'react';
import { CardFace } from './Card.jsx';
import { cardLabel, rankLabel } from './cards.js';
import './preview.css';

// Scripted demo: deal 5 cards → study → flip face down → type them back (rank, then suit) → perfect → loop.
const CARDS = ['QD', '7S', 'AH', 'KC', '9D'];
const START = { phase: 'deal', dealt: 0, entered: 0, pending: null };

function buildScript() {
  const out = []; // [delayMs, patch]
  CARDS.forEach((_, i) => out.push([i ? 230 : 450, { dealt: i + 1 }]));
  out.push([350, { phase: 'study' }]);
  out.push([1500, { phase: 'recall' }]);
  CARDS.forEach((id, i) => {
    out.push([i ? 330 : 650, { pending: id[0] }]);
    out.push([300, { pending: null, entered: i + 1 }]);
  });
  out.push([250, { phase: 'done' }]);
  out.push([1500, { phase: 'fade' }]);
  out.push([450, START]);
  return out;
}
const SCRIPT = buildScript();
const STILL = { phase: 'recall', dealt: 5, entered: 3, pending: 'K' };
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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
        setS((p) => ({ ...p, ...patch }));
        tick();
      }, delay);
    };
    tick();
    return () => clearTimeout(timer);
  }, [active]);

  const { phase, dealt, entered, pending } = s;
  const recall = phase === 'recall' || phase === 'done' || phase === 'fade';
  let label = <>Memorise <b>5</b> cards</>;
  if (phase === 'recall') label = <>Recall them in order</>;
  if (phase === 'done' || phase === 'fade') label = <>Perfect! <b>5</b>/5 · next: 6</>;

  return (
    <div className={`pv-dm-root is-${phase}`}>
      <div className="pv-dm-label" key={phase === 'fade' ? 'done' : phase}>{label}</div>
      <div className="pv-dm-row">
        {CARDS.map((id, i) => {
          if (i >= dealt) return <span key={i} className="pv-dm-slot" />;
          const down = recall && i >= entered;
          const cls = `pv-dm-card ${down ? 'is-down' : ''} ${recall && i < entered ? 'is-right' : ''} ${phase === 'recall' && i === entered ? 'is-current' : ''}`;
          return (
            <span key={i} className={cls}>
              <span className="pv-dm-inner">
                <span className="pv-dm-front"><CardFace id={id} /></span>
                <span className="pv-dm-back"><i /></span>
              </span>
            </span>
          );
        })}
      </div>
      <div className="pv-dm-input">
        {phase === 'deal' || phase === 'study' ? (
          <span className="pv-dm-bar"><i /></span>
        ) : (
          <span className={`pv-dm-chip ${pending ? 'is-on' : ''}`}>
            {pending ? <><b>{rankLabel(pending)}</b><em>?</em></> : entered > 0 ? <b className={/[HD]/.test(CARDS[entered - 1][1]) ? 'red' : ''}>{cardLabel(CARDS[entered - 1])} ✓</b> : <span>rank, then suit</span>}
          </span>
        )}
      </div>
    </div>
  );
}
