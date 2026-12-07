import { SESSION, TIERS } from './sentences.js';

const BARS = 15;

/** Speaker orb with waveform bars that dance while the sentence is playing. */
export function Speaker({ on, mode }) {
  return (
    <div className={`lt-speaker ${on ? 'is-on' : ''}`} data-speaking={on ? '1' : ''}>
      <div className="lt-orb">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {mode === 'flash' ? (
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" />
          ) : (
            <path d="M4 9v6h4l5 4.5v-15L8 9H4Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Zm-2.5-8.7v2.1a7 7 0 0 1 0 13.2v2.1a9 9 0 0 0 0-17.4Z" />
          )}
        </svg>
      </div>
      <div className="lt-wave">
        {Array.from({ length: BARS }, (_, i) => (
          <i key={i} style={{ '--i': i, '--h': 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + 0.6)) }} />
        ))}
      </div>
    </div>
  );
}

/** Progress pips for the session; finished ones tinted by accuracy. */
export function Pips({ idx, results }) {
  return (
    <div className="lt-pips">
      {Array.from({ length: SESSION }, (_, i) => {
        const r = results[i];
        const cls = r ? (r.accuracy >= 90 ? 'good' : r.accuracy >= 60 ? 'mid' : 'bad') : i === idx ? 'now' : '';
        return <i key={i} className={cls} />;
      })}
    </div>
  );
}

export function TierTag({ tier }) {
  return <span className={`lt-tier lt-tier-${TIERS[tier].id}`}>{TIERS[tier].label}</span>;
}

/** The player's typed sentence in mono with a block caret. */
export function TypedLine({ value, blocked }) {
  return (
    <div className={`lt-typed ${value ? '' : 'is-empty'} ${blocked ? 'is-blocked' : ''}`}>
      <span className="lt-typed-text">{value}</span>
      <span className="lt-caret" />
      {!value && <span className="lt-placeholder">{blocked ? 'read it…' : 'type what you heard'}</span>}
    </div>
  );
}

/** Word-level diff: green right, red wrong with the expected word above, dashed missing words. */
export function DiffView({ ops }) {
  return (
    <div className="lt-diff">
      {ops.map((o, i) => {
        const style = { '--d': `${Math.min(i, 24) * 28}ms` };
        if (o.type === 'ok') return <span key={i} className="lt-w lt-w-ok" style={style}>{o.word}</span>;
        if (o.type === 'miss') return <span key={i} className="lt-w lt-w-miss" style={style} title="missing">{o.word}</span>;
        if (o.type === 'extra') return <span key={i} className="lt-w lt-w-extra" style={style} title="extra"><s>{o.typed}</s></span>;
        return (
          <span key={i} className="lt-w lt-w-sub" style={style}>
            <em>{o.word}</em>
            <s>{o.typed}</s>
          </span>
        );
      })}
    </div>
  );
}

/** slow / normal / fast segmented switch. */
export function RateSwitch({ rates, value, onPick }) {
  return (
    <div className="lt-rate">
      {rates.map((r, i) => <span key={r.id} role="button" className={i === value ? 'on' : ''} onClick={() => onPick?.(i)}>{r.label}</span>)}
    </div>
  );
}
