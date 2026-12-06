import { Overlay } from '../kit/index.js';
import { WpmChart } from '../typing-core/index.js';
import { MODES, SEQ } from './modes.js';
import DurationPicker from './DurationPicker.jsx';

/** Game-over card: headline stats, per-mode accuracy and the wpm graph. */
export default function Results({ r, best, duration, onPick, onAction }) {
  const c = r.chars;
  const stopped = r.reason !== 'time';
  return (
    <Overlay
      eyebrow={r.isNew ? 'new best!' : stopped ? 'test stopped' : `${r.duration}s test complete`}
      title={r.isNew ? 'New personal best' : stopped ? 'Stopped early (not scored)' : 'Time!'}
      stats={[
        { label: 'wpm', value: Math.round(r.wpm), big: true },
        { label: 'raw', value: Math.round(r.raw) },
        { label: 'accuracy', value: `${Math.round(r.acc)}%` },
        { label: 'characters', value: `${c.correct}/${c.incorrect}/${c.extra}/${c.missed}` },
        { label: `best ${r.duration}s`, value: best ?? '-' },
      ]}
      action="Press Enter to play again"
      onAction={onAction}
    >
      <div className="mt-modes">
        {SEQ.map((m) => {
          const s = r.modes[m];
          const keys = s.ok + s.bad;
          const acc = keys ? Math.round((100 * s.ok) / keys) : null;
          return (
            <div key={m} className={`mt-mrow ${acc == null ? 'none' : ''}`} data-mode={m}>
              <span className="mt-mname">{MODES[m].label}</span>
              <span className="mt-mbar"><i style={{ width: `${acc ?? 0}%` }} className={acc != null && acc < 85 ? 'low' : ''} /></span>
              <b>{acc == null ? '-' : `${acc}%`}</b>
              <small>{s.wordsOk}/{s.words} words</small>
            </div>
          );
        })}
      </div>
      <WpmChart samples={r.samples} className="mt-chart" />
      <DurationPicker duration={duration} onPick={onPick} />
    </Overlay>
  );
}
