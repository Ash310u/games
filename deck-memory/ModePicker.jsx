/** Mode list for the start and summary screens; number keys 1–4 select. */
export default function ModePicker({ modes, sel, bests, onPick, compact = false }) {
  return (
    <div className={`dm-modes ${compact ? 'compact' : ''}`}>
      {modes.map((m, i) => (
        <button
          key={m.id}
          type="button"
          data-mode={m.id}
          className={`dm-mode-opt ${i === sel ? 'is-sel' : ''}`}
          onClick={(e) => { e.currentTarget.blur(); onPick(i); }}
        >
          <kbd>{i + 1}</kbd>
          <span className="dm-mode-name">{m.name}{!compact && <small>{m.desc}</small>}</span>
          <span className="dm-mode-best">{bests[i] != null ? m.fmt(bests[i]) : ''}</span>
        </button>
      ))}
    </div>
  );
}
