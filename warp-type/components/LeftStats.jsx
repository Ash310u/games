import { liveStats } from '../../typing-core/index.js';
import { STAGES } from '../useWarpGame.js';

export default function LeftStats({ st, cfg }) {
  const s = liveStats(st, performance.now());
  const row = (label, value, cls = '') => (
    <div className="srow"><span className="lbl">{label}</span><span className={`val ${cls}`}>{value}</span></div>
  );
  return (
    <aside className="side pbox">
      <div className="lbl">wpm</div>
      <div className="big">{Math.round(s.wpm)}</div>
      <div className="rows">
        {row('raw', Math.round(s.raw))}
        {row('acc', `${Math.round(s.acc)}%`)}
        {row('errors', st.wrongKeys, st.wrongKeys ? 'bad' : '')}
        {row('words', st.wi)}
        {row('combo', `x${st.combo}`, st.combo >= 5 ? 'hot' : '')}
      </div>
      <div className="lbl">{cfg.mode === 'warp' ? 'checkpoint' : 'time left'}</div>
      {cfg.mode === 'warp' ? (
        <>
          <div className="mid timer">
            {s.secs.toFixed(1)}
            <span className="sub">/{STAGES[Math.min(st.stage, STAGES.length - 1)]}s</span>
          </div>
          <div className="stages">
            {STAGES.map((x, i) => (
              <span key={x} className={i < st.stage ? 'done' : i === st.stage ? 'now' : ''}>{x}</span>
            ))}
          </div>
        </>
      ) : (
        <div className="mid timer">{Math.max(0, Math.ceil(cfg.time - s.secs))}<span className="sub">s</span></div>
      )}
    </aside>
  );
}
