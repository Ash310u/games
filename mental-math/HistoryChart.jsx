const N = 12;

/** Bars for the last sprint scores of a set; the newest is highlighted when just played. */
export default function HistoryChart({ history, current }) {
  const rows = history.slice(-N);
  if (!rows.length) return <p className="mm-empty">Finish a 60s sprint to start your curve.</p>;
  const max = Math.max(...rows.map((h) => h.score), 1);
  const top = rows.findIndex((h) => h.score === max);
  return (
    <div className="mm-chart" role="img" aria-label={`Last ${rows.length} sprint scores: ${rows.map((h) => h.score).join(', ')}`}>
      <div className="mm-bars">
        {rows.map((h, i) => {
          const isLast = current && i === rows.length - 1;
          return (
            <div key={h.at ?? i} className={`mm-bar ${isLast ? 'now' : ''}`} style={{ '--h': `${Math.max(4, (h.score / max) * 100)}%` }} title={`${h.score} correct · ${h.acc}% · ${new Date(h.at).toLocaleDateString()}`}>
              <i style={{ height: 'var(--h)' }} />
              {(isLast || i === top) && <span>{h.score}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
