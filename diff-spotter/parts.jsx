const MODES = [
  { id: 'classic', name: 'Classic', desc: '3 lives · 15s → 6s clock' },
  { id: 'practice', name: 'Practice', desc: 'no clock · no lives' },
];

/** Classic / practice toggle shown on the start and game-over cards. */
export function ModePicker({ mode, onPick, compact = false }) {
  return (
    <div className={`ds-modes${compact ? ' compact' : ''}`}>
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          className={`ds-mode${mode === m.id ? ' on' : ''}`}
          onMouseDown={(e) => { e.preventDefault(); onPick(m.id); }}
        >
          <b>{m.name}</b>
          {!compact && <span>{m.desc}</span>}
        </button>
      ))}
    </div>
  );
}

/** Accuracy per mutation type, weakest first. */
export function TypeBreakdown({ byType }) {
  const rows = Object.entries(byType)
    .map(([label, [hit, seen]]) => ({ label, hit, seen, acc: hit / seen }))
    .sort((a, b) => a.acc - b.acc || b.seen - a.seen)
    .slice(0, 8);
  if (!rows.length) return null;
  return (
    <div className="ds-types">
      <div className="ds-types-head">accuracy by mutation</div>
      {rows.map((r) => (
        <div key={r.label} className="ds-type-row">
          <span className="ds-type-name">{r.label}</span>
          <span className="ds-type-bar">
            <i style={{ transform: `scaleX(${r.acc})` }} className={r.acc >= 0.75 ? 'good' : r.acc >= 0.4 ? 'mid' : 'bad'} />
          </span>
          <span className="ds-type-num">{r.hit}/{r.seen}</span>
        </div>
      ))}
    </div>
  );
}

/** Three pips showing how subtle the current mutation is. */
export function Subtlety({ tier }) {
  return (
    <span className="ds-subtle" title="subtlety">
      subtlety
      {[1, 2, 3].map((t) => <i key={t} className={t <= tier ? 'on' : ''} />)}
    </span>
  );
}
