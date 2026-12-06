/** Stepped wpm / raw graph with error markers, from a session's per-second samples. */
export default function WpmChart({ samples, className = '' }) {
  if (samples.length < 2) return <div className={`tc-chart empty ${className}`}>run too short for a graph</div>;
  const Wd = 800, Ht = 170, L = 40, B = 22, T = 10;
  const max = Math.max(10, ...samples.map((s) => Math.max(s.wpm, s.raw))) * 1.15;
  const n = samples.length;
  const x = (i) => L + (i / (n - 1)) * (Wd - L - 10);
  const y = (v) => T + (1 - v / max) * (Ht - T - B);
  const step = (key) => samples.map((s, i) => (i ? `H${x(i)}V${y(s[key])}` : `M${x(0)} ${y(s[key])}`)).join('');
  const ticks = [0, Math.round(max / 2), Math.round(max)];
  return (
    <div className={`tc-chart ${className}`}>
      <svg viewBox={`0 0 ${Wd} ${Ht}`} shapeRendering="crispEdges">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={Wd - 10} y1={y(t)} y2={y(t)} style={{ stroke: 'var(--tc-grid, #1d2b53)' }} strokeWidth="2" strokeDasharray="4 4" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        <path d={step('raw')} fill="none" style={{ stroke: 'var(--tc-sub, #5f574f)' }} strokeWidth="4" />
        <path d={step('wpm')} fill="none" style={{ stroke: 'var(--tc-caret, #ffec27)' }} strokeWidth="4" />
        {samples.map((s, i) => s.err > 0 && (
          <rect key={i} x={x(i) - 4} y={Ht - B - 8 - Math.min(4, s.err) * 6} width="8" height={8 + Math.min(4, s.err) * 6} style={{ fill: 'var(--tc-err, #ff004d)' }} />
        ))}
        <text x={L} y={Ht - 4}>1s</text>
        <text x={Wd - 10} y={Ht - 4} textAnchor="end">{samples[n - 1].s}s</text>
      </svg>
      <div className="tc-legend"><span className="y">■ wpm</span><span className="g">■ raw</span><span className="r">■ errors</span></div>
    </div>
  );
}
