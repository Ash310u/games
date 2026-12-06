import { memo, useEffect, useRef, useState } from 'react';
import { keyInfo } from './logic.js';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** green (strong, w=0) → amber → red (weak, w=1) */
export const heatColor = (w) => `hsl(${Math.round(140 * (1 - w))} 72% ${48 + 6 * (1 - Math.abs(w - 0.5) * 2)}%)`;

const fmtPct = (x) => `${(x * 100).toFixed(x > 0 && x < 0.1 ? 1 : 0)}%`;

function KeyDetail({ c, info, focus }) {
  if (!c) return <div className="wk-detail wk-detail-empty">hover a key, or start typing, to see its numbers</div>;
  return (
    <div className="wk-detail">
      <span className="wk-detail-key" style={info ? { '--wk-heat': heatColor(info.w) } : undefined}>{c}</span>
      {info ? (
        <>
          <span><b>{info.n}</b> tries</span>
          <span><b>{fmtPct(info.miss)}</b> missed</span>
          <span><b>{Math.round(info.lat)}</b> ms avg</span>
          <span><b>{Math.round(info.w * 100)}</b> weakness</span>
        </>
      ) : <span>not enough data yet</span>}
      {focus && <span className="wk-detail-tag">focus key</span>}
    </div>
  );
}

/**
 * QWERTY heatmap. `profile` is the live profile (history + this drill).
 * `pulse` = { c, ok, id } flashes the last key typed.
 */
function Keyboard({ profile, focus = [], pulse, compact = false }) {
  const [hover, setHover] = useState(null);
  const refs = useRef({});

  useEffect(() => {
    const el = pulse && refs.current[pulse.c];
    if (!el) return;
    el.classList.remove('hit-ok', 'hit-bad');
    void el.offsetWidth; // restart the CSS animation
    el.classList.add(pulse.ok ? 'hit-ok' : 'hit-bad');
  }, [pulse?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = hover ?? pulse?.c ?? null;

  return (
    <div className={`wk-kb ${compact ? 'compact' : ''}`}>
      <div className="wk-kb-rows" onMouseLeave={() => setHover(null)}>
        {ROWS.map((row, r) => (
          <div className="wk-kb-row" key={row} style={{ '--wk-off': r }}>
            {row.split('').map((c) => {
              const info = keyInfo(profile.keys[c]);
              return (
                <div
                  key={c}
                  ref={(el) => { refs.current[c] = el; }}
                  className={`wk-key ${info ? '' : 'nodata'} ${focus.includes(c) ? 'focus' : ''}`}
                  style={info ? { '--wk-heat': heatColor(info.w) } : undefined}
                  onMouseEnter={() => setHover(c)}
                  title={info ? `${c}: ${info.n} tries, ${fmtPct(info.miss)} missed, ${Math.round(info.lat)} ms` : `${c}: no data yet`}
                  data-key={c}
                  data-w={info ? info.w.toFixed(2) : ''}
                >
                  <b>{c}</b>
                  <small>{info ? fmtPct(info.miss) : '–'}</small>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="wk-kb-foot">
        <div className="wk-legend">
          <span>strong</span><i className="wk-legend-bar" /><span>weak</span>
          <i className="wk-legend-none" /><span>no data</span>
          <i className="wk-legend-focus" /><span>focus</span>
        </div>
        {!compact && <KeyDetail c={shown} info={shown ? keyInfo(profile.keys[shown]) : null} focus={focus.includes(shown)} />}
      </div>
    </div>
  );
}

export default memo(Keyboard);
