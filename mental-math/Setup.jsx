import { ALL_TABLES, SETS } from './facts.js';

/** Start-screen pickers: problem set (1–7), times tables, sprint/endless. */
export default function Setup({ prefs, cursor, bests, onPick, onFormat, onTable, onAll }) {
  const current = SETS.find((s) => s.id === prefs.setId);
  return (
    <div className="mm-setup">
      <div className="mm-sets">
        {SETS.map((s, i) => {
          const best = bests[s.id][0];
          return (
            <button
              key={s.id}
              className={`mm-set ${s.id === prefs.setId ? 'on' : ''}`}
              data-set={s.id}
              onClick={(e) => { e.currentTarget.blur(); onPick(s.id); }}
            >
              <kbd>{i + 1}</kbd>
              <span className="mm-set-sym">{s.short}</span>
              <span className="mm-set-name">{s.name}</span>
              <small>{best != null ? `best ${best}` : s.sample}</small>
            </button>
          );
        })}
      </div>

      <div className={`mm-tables ${current.tables ? '' : 'off'}`}>
        <span className="mm-row-label">tables</span>
        <div className="mm-chips">
          {ALL_TABLES.map((t, i) => (
            <button
              key={t}
              className={`mm-chip ${prefs.tables.includes(t) ? 'on' : ''} ${current.tables && i === cursor ? 'cur' : ''}`}
              disabled={!current.tables}
              onClick={(e) => { e.currentTarget.blur(); onTable(t, i); }}
            >{t}</button>
          ))}
          <button className="mm-chip mm-all" disabled={!current.tables} onClick={(e) => { e.currentTarget.blur(); onAll(); }}>
            {prefs.tables.length === ALL_TABLES.length ? '7–9' : 'all'}
          </button>
        </div>
      </div>

      <div className="mm-format">
        <span className="mm-row-label">format <kbd>F</kbd></span>
        <div className="mm-seg" onClick={onFormat} role="button" tabIndex={-1}>
          <span className={prefs.format === 'sprint' ? 'on' : ''}>60s sprint</span>
          <span className={prefs.format === 'endless' ? 'on' : ''}>endless practice</span>
        </div>
      </div>
    </div>
  );
}
