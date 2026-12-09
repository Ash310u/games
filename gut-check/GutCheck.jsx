import { useState } from 'react';
import Shell from './Shell.jsx';
import Home from './Home.jsx';
import Run from './Run.jsx';
import Result from './Result.jsx';
import Archive from './Archive.jsx';
import { dailyPuzzle, practicePuzzle } from './puzzle.js';
import { todayNo } from './days.js';
import { loadRuns, saveRun } from './storage.js';
import './gut-check.css';

/** Gut Check: a daily set of five perception events with one score. */
export default function GutCheck({ backHref }) {
  const [today] = useState(todayNo);
  const [runs, setRuns] = useState(loadRuns);
  const [view, setView] = useState({ name: 'home' });

  const home = () => setView({ name: 'home' });
  const playDay = (no) => setView({ name: 'run', no, events: dailyPuzzle(no), id: Date.now() });
  const practice = () => setView({ name: 'run', no: null, events: practicePuzzle(), id: Date.now() });
  const showDay = (no) => {
    const run = runs[no];
    if (run) setView({ name: 'result', no, scores: run.scores, counted: run });
    else playDay(no);
  };
  const finish = (results) => {
    const scores = results.map((r) => r.score);
    let counted = null;
    if (view.no !== null) { counted = saveRun(view.no, scores); setRuns(loadRuns()); }
    setView({ name: 'result', no: view.no, scores, counted });
  };

  const label = view.name === 'home' || view.name === 'archive' ? null : view.no === null ? 'practice' : `#${view.no}`;
  return (
    <Shell backHref={backHref} label={label}>
      {view.name === 'home' && <Home no={today} run={runs[today]} onPlay={() => showDay(today)} onArchive={() => setView({ name: 'archive' })} onPractice={practice} />}
      {view.name === 'run' && <Run key={view.id} events={view.events} onFinish={finish} />}
      {view.name === 'result' && (
        <Result
          label={view.no === null ? 'practice' : `#${view.no}`} scores={view.scores} counted={view.counted}
          daily={view.no === today} nextNo={today + 1} onPractice={practice} onHome={home}
        />
      )}
      {view.name === 'archive' && <Archive today={today} runs={runs} onPick={showDay} onHome={home} />}
    </Shell>
  );
}
