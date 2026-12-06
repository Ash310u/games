const REASON = {
  destroyed: 'hull destroyed',
  time: 'time up',
  stopped: 'mission aborted',
  complete: 'warp complete — all checkpoints cleared',
};

function Chart({ samples }) {
  if (samples.length < 2) return <div className="chart pbox empty">run too short for a graph</div>;
  const Wd = 800, Ht = 170, L = 40, B = 22, T = 10;
  const max = Math.max(10, ...samples.map((s) => Math.max(s.wpm, s.raw))) * 1.15;
  const n = samples.length;
  const x = (i) => L + (i / (n - 1)) * (Wd - L - 10);
  const y = (v) => T + (1 - v / max) * (Ht - T - B);
  const step = (key) => samples.map((s, i) => (i ? `H${x(i)}V${y(s[key])}` : `M${x(0)} ${y(s[key])}`)).join('');
  const ticks = [0, Math.round(max / 2), Math.round(max)];
  return (
    <div className="chart pbox">
      <svg viewBox={`0 0 ${Wd} ${Ht}`} shapeRendering="crispEdges">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={Wd - 10} y1={y(t)} y2={y(t)} stroke="#1d2b53" strokeWidth="2" strokeDasharray="4 4" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        <path d={step('raw')} fill="none" stroke="#5f574f" strokeWidth="4" />
        <path d={step('wpm')} fill="none" stroke="#ffec27" strokeWidth="4" />
        {samples.map((s, i) => s.err > 0 && (
          <rect key={i} x={x(i) - 4} y={Ht - B - 8 - Math.min(4, s.err) * 6} width="8" height={8 + Math.min(4, s.err) * 6 - 8 + 8} fill="#ff004d" />
        ))}
        <text x={L} y={Ht - 4}>1s</text>
        <text x={Wd - 10} y={Ht - 4} textAnchor="end">{samples[n - 1].s}s</text>
      </svg>
      <div className="legend"><span className="y">■ wpm</span><span className="g">■ raw</span><span className="r">■ errors</span></div>
    </div>
  );
}

export default function Results({ r, onRestart }) {
  const c = r.chars;
  const stat = (label, v, cls = '') => (
    <div className="stat"><div className="lbl">{label}</div><div className={`v ${cls}`}>{v}</div></div>
  );
  return (
    <section className="results">
      <div className={`reason ${r.reason}`}>{REASON[r.reason]}{r.newBest && <span className="best"> · new best!</span>}</div>
      <div className="res-top">
        <div className="res-main">
          <div><div className="lbl">wpm</div><div className="huge">{Math.round(r.wpm)}</div></div>
          <div><div className="lbl">acc</div><div className="huge">{Math.round(r.acc)}%</div></div>
        </div>
        <Chart samples={r.samples} />
      </div>
      <div className="res-grid">
        {stat('test', r.mode === 'warp' ? `warp ${r.stage}/6` : `time ${r.time}`)}
        {stat('raw', Math.round(r.raw))}
        {stat('characters', <><span className="ok">{c.correct}</span>/<span className="bad">{c.incorrect}</span>/<span className="ex">{c.extra}</span>/<span className="mi">{c.missed}</span></>)}
        {stat('time', `${Math.round(r.secs)}s`)}
        {stat('score', r.score, 'y')}
        {stat('max combo', `x${r.maxCombo}`)}
        {stat('hits taken', r.hits, r.hits ? 'bad' : '')}
        {stat('best wpm', r.best, 'y')}
      </div>
      <div className="again">
        <button className="pbtn" onClick={(e) => { e.currentTarget.blur(); onRestart(); }}>next run</button>
        <span className="lbl">enter / tab</span>
      </div>
    </section>
  );
}
