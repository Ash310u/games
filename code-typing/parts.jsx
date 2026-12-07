import { CHOICES } from './snippets.js';
import { troubleList } from './engine.js';

/** Language chips, chosen with the number keys or by clicking / tapping. */
export function LangPicker({ value, bests, compact, onPick }) {
  return (
    <div className={`ct-picker${compact ? ' compact' : ''}`}>
      {CHOICES.map((l, i) => (
        <div
          key={l.id} role="button" aria-pressed={l.id === value}
          className={`ct-pick${l.id === value ? ' on' : ''}`} style={{ '--ct-lang': l.color }}
          onClick={() => onPick?.(l.id)}
        >
          <kbd>{i + 1}</kbd>
          <span>{compact ? l.short : l.label}</span>
          {!compact && <em>{bests[l.id] != null ? `${bests[l.id]} wpm` : '–'}</em>}
        </div>
      ))}
    </div>
  );
}

const show = (k) => (k === ' ' ? '␣' : k);

/** Ranked list of trouble symbols with error / slow counts and a bar. */
export function TroubleList({ chars, limit = 5, title, empty = 'no trouble symbols, clean run' }) {
  const rows = troubleList(chars, limit);
  const max = rows[0]?.score || 1;
  return (
    <div className="ct-trouble">
      {title && <div className="ct-trouble-head">{title}</div>}
      {rows.length === 0 && <div className="ct-trouble-empty">{empty}</div>}
      {rows.map((r) => (
        <div className="ct-trow" key={r.k}>
          <code>{show(r.k)}</code>
          <div className="ct-tbar"><div style={{ width: `${(r.score / max) * 100}%` }} /></div>
          <span className="ct-terr">{r.err} err</span>
          <span className="ct-tslow">{r.slow} slow</span>
          <span className="ct-tavg">{Math.round(r.avg)}ms</span>
        </div>
      ))}
    </div>
  );
}

/** Compact chips for the all-time view. */
export function TroubleChips({ chars, limit = 6 }) {
  const rows = troubleList(chars, limit);
  if (!rows.length) return null;
  return (
    <div className="ct-chips">
      <span>all-time trouble</span>
      {rows.map((r) => <code key={r.k}>{show(r.k)}</code>)}
    </div>
  );
}
