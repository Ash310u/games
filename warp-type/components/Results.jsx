import { WpmChart } from '../../typing-core/index.js';

const REASON = {
  destroyed: 'hull destroyed',
  time: 'time up',
  stopped: 'mission aborted',
  complete: 'warp complete — all checkpoints cleared',
};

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
        <WpmChart samples={r.samples} className="pbox" />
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
