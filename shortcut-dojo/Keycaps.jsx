import { strokeCaps } from './keys.js';

/** One stroke as joined keycaps: [Ctrl][Shift][P]. tone: ok | bad | ghost | answer | done */
export function Stroke({ caps, tone = '' }) {
  return (
    <span className={`sd-stroke ${tone}`}>
      {caps.map((c, i) => (
        <kbd key={i} className={`sd-cap${c.length > 1 ? ' wide' : ''}`}>{c}</kbd>
      ))}
    </span>
  );
}

/** A full answer: strokes in order, the first `done` of them lit. */
export function Answer({ strokes, done = 0, tone = 'answer' }) {
  return (
    <span className="sd-seq">
      {strokes.map((s, i) => <Stroke key={i} caps={strokeCaps(s)} tone={i < done ? 'done' : tone} />)}
    </span>
  );
}
