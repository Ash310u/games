import { EVENTS } from './puzzle.js';
import { dayLabel } from './days.js';
import { useKey } from './keys.js';
import EventIcon from './Icons.jsx';

/** Start screen: today's puzzle, the archive and free practice. */
export default function Home({ no, run, onPlay, onArchive, onPractice }) {
  useKey((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'enter' || k === ' ') { e.preventDefault(); onPlay(); }
    else if (k === 'a') { e.preventDefault(); onArchive(); }
    else if (k === 'p') { e.preventDefault(); onPractice(); }
  });
  const go = (fn) => (e) => { e.currentTarget.blur(); fn(); };
  return (
    <div className="gch-home">
      <span className="gch-tag">#{no} · {dayLabel(no)}</span>
      <h1 className="gch-title"><span>Gut Check</span></h1>
      <div className="gch-icons">
        {EVENTS.map((ev) => <div key={ev.id} style={{ background: ev.color }} title={ev.name}><EventIcon id={ev.id} /></div>)}
      </div>
      <p className="gch-lede">Five tiny tests of instinct. Two minutes. One score.</p>
      {run && <p className="gch-played">Today's score: <b>{run.total}</b> / 500</p>}
      <div className="gch-btns">
        <button type="button" className="gch-btn primary" onClick={go(onPlay)}>{run ? "See today's result" : '▶ Play today'}</button>
        <button type="button" className="gch-btn" onClick={go(onArchive)}>Archive</button>
        <button type="button" className="gch-btn" onClick={go(onPractice)}>Practice</button>
      </div>
      <p className="gch-hint gch-keys">Enter to play · A archive · P practice</p>
    </div>
  );
}
