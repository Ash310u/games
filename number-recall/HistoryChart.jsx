import { useState } from 'react';

const W = 380, H = 120, PAD = { l: 26, r: 12, t: 14, b: 20 };

/** Max span per session for one mode, as a thin line with hoverable points. */
export default function HistoryChart({ history, label }) {
  const [hover, setHover] = useState(null);
  const pts = history.slice(-20);
  if (pts.length === 0) return null;

  const max = Math.max(6, ...pts.map((p) => p.max)) + 1;
  const min = Math.max(0, Math.min(...pts.map((p) => p.max)) - 2);
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const x = (i) => PAD.l + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
  const y = (v) => PAD.t + ih - ((v - min) / (max - min)) * ih;
  const ticks = [min, Math.round((min + max) / 2), max];
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.max).toFixed(1)}`).join(' ');
  const last = pts.length - 1;
  const h = hover ?? last;

  return (
    <figure className="nr-chart" data-sessions={pts.length}>
      <figcaption>
        <span>max span per session · {label}</span>
        <span className="nr-chart-read">
          {hover == null ? 'latest' : `session ${hover + 1} of ${pts.length}`}: <b>{pts[h].max}</b>
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Max span over the last ${pts.length} sessions`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="nr-chart-grid" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
            <text className="nr-chart-tick" x={PAD.l - 7} y={y(t) + 3.5} textAnchor="end">{t}</text>
          </g>
        ))}
        <path className="nr-chart-line" d={path} />
        {pts.map((p, i) => (
          <g key={i} onMouseEnter={() => setHover(i)}>
            <rect x={x(i) - iw / pts.length / 2} y={PAD.t} width={Math.max(10, iw / pts.length)} height={ih} fill="transparent" />
            <circle className={`nr-chart-dot ${i === h ? 'is-on' : ''}`} cx={x(i)} cy={y(p.max)} r={i === h ? 5 : 3.5} />
          </g>
        ))}
        <text className="nr-chart-tick" x={PAD.l} y={H - 4}>older</text>
        <text className="nr-chart-tick" x={W - PAD.r} y={H - 4} textAnchor="end">latest</text>
      </svg>
    </figure>
  );
}
