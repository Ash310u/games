import { memo } from 'react';

const W = 320, H = 92, PAD_L = 22, PAD_R = 8, PAD_T = 10, PAD_B = 16;

/** Small line chart of N over recent blocks (stored history). */
function NChart({ entries, title = 'N over time' }) {
  const pts = entries.slice(-30);
  if (pts.length < 2) {
    return (
      <div className="nb-chart is-empty">
        <div className="nb-chart-title">{title}</div>
        <div className="nb-chart-empty">Play a couple of blocks to see your N climb.</div>
      </div>
    );
  }
  const maxN = Math.max(3, ...pts.map((p) => p.n));
  const x = (i) => PAD_L + (i * (W - PAD_L - PAD_R)) / (pts.length - 1);
  const y = (n) => PAD_T + ((maxN - n) * (H - PAD_T - PAD_B)) / (maxN - 1);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.n).toFixed(1)}`).join(' ');
  const ticks = Array.from({ length: maxN }, (_, i) => i + 1);
  return (
    <div className="nb-chart">
      <div className="nb-chart-title">{title} <span>last {pts.length} blocks</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} aria-label="N per block">
        {ticks.map((n) => (
          <g key={n}>
            <line x1={PAD_L} x2={W - PAD_R} y1={y(n)} y2={y(n)} className="nb-grid-line" />
            <text x={PAD_L - 8} y={y(n) + 3.5} className="nb-tick">{n}</text>
          </g>
        ))}
        <path d={`${path} L${x(pts.length - 1)},${H - PAD_B} L${x(0)},${H - PAD_B} Z`} className="nb-area" />
        <path d={path} className="nb-line" />
        {pts.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.n)} r={i === pts.length - 1 ? 3.6 : 2.4} className={`nb-pt ${p.acc >= 80 ? 'up' : p.acc < 50 ? 'down' : ''}`}>
            <title>{`${p.n}-back · ${p.acc}%`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

export default memo(NChart);
