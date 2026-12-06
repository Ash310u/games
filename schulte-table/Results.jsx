import { useEffect, useRef, useState } from 'react';
import { Overlay, useBest } from '../kit/index.js';
import { cfgLabel, fmtTime } from './logic.js';
import Settings from './Settings.jsx';

/** Best time for a config (keyed by config so useBest re-reads storage). */
export function BestLine({ bestKey, label }) {
  const [best] = useBest(`schulte-table-${bestKey}`, { lowerIsBetter: true });
  return (
    <div className="st-bestline" data-best={best ?? ''}>
      best for {label}: <b>{best == null ? 'none yet' : fmtTime(best)}</b>
    </div>
  );
}

/** Game-over card: time, errors, pace, recent-times chart and settings for the next run. */
export default function Results({ result, settings, onSettings, onAction }) {
  const { time, errors, avg, key, history } = result;
  const [best, record] = useBest(`schulte-table-${key}`, { lowerIsBetter: true });
  const [isNew, setIsNew] = useState(false);
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    setIsNew(record(time));
  }, [record, time]);

  return (
    <Overlay
      eyebrow={isNew ? 'new best!' : 'table cleared'}
      title={isNew ? 'New personal best' : cfgLabel(result.settings)}
      stats={[
        { label: 'time', value: fmtTime(time), big: true },
        { label: 'errors', value: errors },
        { label: 's / item', value: avg.toFixed(2) },
        { label: 'best', value: best == null ? fmtTime(time) : fmtTime(best) },
      ]}
      action="Press Enter to play again"
      onAction={onAction}
    >
      <RecentChart history={history} best={best ?? time} label={cfgLabel(result.settings)} />
      <Settings settings={settings} onChange={onSettings} />
    </Overlay>
  );
}

function RecentChart({ history, best, label }) {
  const max = Math.max(...history.map((h) => h.t));
  return (
    <div className="st-chart" data-runs={history.length}>
      <div className="st-chart-head">
        <span>recent runs · {label}</span>
        <span>{history.length} {history.length === 1 ? 'run' : 'runs'}</span>
      </div>
      <div className="st-bars">
        {history.map((h, i) => {
          const last = i === history.length - 1;
          const top = h.t === best;
          return (
            <div key={h.at + '-' + i} className={`st-bar ${last ? 'is-last' : ''} ${top ? 'is-best' : ''}`} title={`${fmtTime(h.t)} · ${h.e} errors`}>
              <small>{h.t < 10 ? h.t.toFixed(1) : Math.round(h.t)}</small>
              <i style={{ height: `${Math.max(8, (h.t / max) * 82)}%` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
