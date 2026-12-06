import { Overlay } from '../kit/index.js';
import Keyboard from './Keyboard.jsx';

function DeltaList({ title, rows, tone }) {
  return (
    <div className={`wk-delta ${tone}`}>
      <div className="wk-delta-title">{title}</div>
      {rows.length === 0 && <div className="wk-delta-none">nothing notable</div>}
      {rows.map((r) => (
        <div className="wk-delta-row" key={r.c} data-key={r.c}>
          <span className="wk-cap">{r.c}</span>
          <span className="wk-delta-nums">
            {Math.round(r.before.miss * 100)}% → {Math.round(r.now.miss * 100)}% miss
            <small>{Math.round(r.before.lat)} → {Math.round(r.now.lat)} ms</small>
          </span>
          <b>{r.delta > 0 ? '+' : '−'}{Math.round(Math.abs(r.delta) * 100)}</b>
        </div>
      ))}
    </div>
  );
}

/** End-of-drill card: speed, per-key changes vs. history, heatmap and the next focus. */
export default function Results({ r, best, profile, onAction }) {
  const { improved, worse } = r.compare;
  const firstRun = profile.sessions <= 1;
  return (
    <Overlay
      eyebrow={r.isNew ? 'new best!' : r.complete ? 'drill complete' : 'drill stopped (not scored)'}
      title={r.isNew ? 'New personal best' : r.complete ? 'Drill done' : 'Stopped early'}
      stats={[
        { label: 'wpm', value: Math.round(r.wpm), big: true },
        { label: 'accuracy', value: `${Math.round(r.acc)}%` },
        { label: 'raw', value: Math.round(r.raw) },
        { label: 'words', value: r.words },
        { label: 'best wpm', value: best ?? '-' },
      ]}
      action="Press Enter for the next drill"
      onAction={onAction}
    >
      <div className="wk-results">
        {firstRun ? (
          <p className="wk-results-note">First drill recorded. Key-by-key changes show up from the next drill on.</p>
        ) : (
          <div className="wk-deltas">
            <DeltaList title="improved vs. your history" rows={improved} tone="good" />
            <DeltaList title="got worse" rows={worse} tone="bad" />
          </div>
        )}
        <Keyboard profile={profile} focus={r.nextFocus} compact />
        <div className="wk-next">
          {r.nextFocus.length
            ? <>Next focus: {r.nextFocus.map((c) => <span key={c} className="wk-cap">{c}</span>)}</>
            : <>Keep going: one more drill finishes calibration.</>}
        </div>
      </div>
    </Overlay>
  );
}
