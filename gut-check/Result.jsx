import { useState } from 'react';
import { EVENTS } from './puzzle.js';
import { total } from './score.js';
import { shareText } from './copy.js';
import { useKey } from './keys.js';

const R = 62, CX = 150, CY = 92;
const corner = (i, f = 1) => {
  const a = (-90 + i * 72) * (Math.PI / 180);
  return [CX + Math.cos(a) * R * f, CY + Math.sin(a) * R * f];
};
const ring = (f) => EVENTS.map((_, i) => corner(i, f).map((v) => v.toFixed(1)).join(',')).join(' ');

/** Per-event chart: a pentagon with one corner per event. */
function Radar({ scores }) {
  const shape = scores.map((s, i) => corner(i, Math.max(0.06, s / 100)).map((v) => v.toFixed(1)).join(',')).join(' ');
  return (
    <svg className="gch-radar" viewBox="0 0 300 180" role="img" aria-label={EVENTS.map((e, i) => `${e.name} ${scores[i]}`).join(', ')}>
      <polygon className="outer" points={ring(1)} />
      <polygon className="inner" points={ring(0.5)} />
      {EVENTS.map((_, i) => { const [x, y] = corner(i); return <path key={i} className="spoke" d={`M${CX} ${CY} L${x} ${y}`} />; })}
      <polygon className="shape" points={shape} />
      {EVENTS.map((e, i) => {
        const [x, y] = corner(i, 1.2);
        const anchor = Math.abs(x - CX) < 4 ? 'middle' : x > CX ? 'start' : 'end';
        return <text key={e.id} x={x} y={y + (i === 0 ? -1 : 6)} textAnchor={anchor}>{e.name} {scores[i]}</text>;
      })}
    </svg>
  );
}

/** End of a run: one score, the chart, and a result to copy. */
export default function Result({ label, scores, counted, daily, nextNo, onPractice, onHome }) {
  const [copied, setCopied] = useState('');
  const sum = total(scores);
  const share = async () => {
    const url = `${window.location.origin}/games/gut-check`;
    try { await navigator.clipboard.writeText(shareText(label, scores, EVENTS, url)); setCopied('Copied'); }
    catch { setCopied('Copy failed'); }
    setTimeout(() => setCopied(''), 1600);
  };
  useKey((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 's') { e.preventDefault(); share(); }
    else if (k === 'p' || k === 'enter') { e.preventDefault(); onPractice(); }
    else if (k === 'h' || k === 'escape') { e.preventDefault(); onHome(); }
  });
  const go = (fn) => (e) => { e.currentTarget.blur(); fn(); };
  return (
    <div className="gch-home gch-final">
      <span className="gch-tag">Gut Check {label}</span>
      <div className="gch-total">{sum} <small>/ 500</small></div>
      <Radar scores={scores} />
      {counted && counted.total !== sum && <p className="gch-played">Your first run of this day scored <b>{counted.total}</b>, and that is the one that counts.</p>}
      <div className="gch-btns">
        <button type="button" className="gch-btn primary" onClick={go(share)}>{copied || 'Share'}</button>
        <button type="button" className="gch-btn" onClick={go(onPractice)}>Keep playing</button>
        <button type="button" className="gch-btn" onClick={go(onHome)}>Home</button>
      </div>
      <p className="gch-hint">{daily ? `Come back tomorrow for #${nextNo}` : 'Practice runs are not recorded'}<span className="gch-keys"> · S share · P practice · H home</span></p>
    </div>
  );
}
