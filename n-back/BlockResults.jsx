import NChart from './NChart.jsx';

const NAMES = { pos: 'position · A', letter: 'letter · L' };

/** Per-stream hits / misses / false alarms table, plus the history chart. */
export default function BlockResults({ result, history, onEnd }) {
  return (
    <div className="nb-results">
      <table className="nb-table">
        <thead>
          <tr><th /><th>hits</th><th>misses</th><th>false alarms</th></tr>
        </thead>
        <tbody>
          {Object.entries(result.streams).map(([s, r]) => (
            <tr key={s} data-stream={s}>
              <th>{NAMES[s]}</th>
              <td className="good">{r.hits}<span>/{r.targets}</span></td>
              <td className={r.misses ? 'warn' : ''}>{r.misses}</td>
              <td className={r.falseAlarms ? 'bad' : ''}>{r.falseAlarms}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <NChart entries={history} />
      {onEnd && (
        <button type="button" tabIndex={-1} className="nb-secondary" onMouseDown={(e) => e.preventDefault()} onClick={onEnd}>
          End session <kbd>Shift</kbd>+<kbd>Enter</kbd>
        </button>
      )}
    </div>
  );
}
