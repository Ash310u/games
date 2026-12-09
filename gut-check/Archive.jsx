import { dateOf } from './days.js';
import { useKey } from './keys.js';

/** Every past puzzle, newest first, with the score of the run that counted. */
export default function Archive({ today, runs, onPick, onHome }) {
  useKey((e) => { if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); onHome(); } });
  const days = Array.from({ length: today }, (_, i) => today - i);
  const fmt = (no) => dateOf(no).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <div className="gch-archive">
      <div className="gch-top">
        <span className="gch-step">Archive</span>
        <button type="button" className="gch-btn small" onClick={(e) => { e.currentTarget.blur(); onHome(); }}>← Home</button>
      </div>
      <h2 className="gch-name"><span>Past puzzles</span></h2>
      <p className="gch-ask">Play any day you missed. Your first run of a day is the one that counts.</p>
      <div className="gch-days">
        {days.map((no) => {
          const run = runs[no];
          return (
            <button key={no} type="button" className={`gch-day ${run ? 'played' : ''} ${no === today ? 'today' : ''}`} onClick={(e) => { e.currentTarget.blur(); onPick(no); }}>
              <b>#{no}</b>
              <span>{no === today ? 'today' : fmt(no)}</span>
              <em>{run ? run.total : 'play'}</em>
            </button>
          );
        })}
      </div>
      {today === 1 && <p className="gch-hint">Today is the first puzzle. Older days will collect here.</p>}
    </div>
  );
}
