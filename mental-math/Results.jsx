import { Overlay } from '../kit/index.js';
import { SET_BY_ID } from './facts.js';
import HistoryChart from './HistoryChart.jsx';

/** Game-over card: score, accuracy, speed, the slowest facts and recent sessions. */
export default function Results({ r, best, onAction }) {
  const set = SET_BY_ID[r.setId];
  const eyebrow = r.isNew ? 'new best!' : r.scored ? `${set.name} · 60s sprint` : r.format === 'endless' ? `${set.name} · endless` : 'sprint ended early (not scored)';
  return (
    <Overlay
      eyebrow={eyebrow}
      title={r.isNew ? 'New personal best' : r.scored ? 'Time!' : 'Session over'}
      stats={[
        { label: 'correct', value: r.score, big: true },
        { label: 'accuracy', value: r.attempts ? `${r.acc}%` : '–' },
        { label: 'avg time', value: r.avg != null ? `${r.avg.toFixed(1)}s` : '–' },
        { label: 'top streak', value: r.bestStreak },
        { label: 'best', value: best ?? '–' },
      ]}
      action="Press Enter to play again"
      onAction={onAction}
    >
      <div className="mm-res">
        <section>
          <h3>facts that slow you down</h3>
          {r.slow.length ? (
            <ul className="mm-slow">
              {r.slow.map((f) => (
                <li key={f.key} className={f.fresh ? 'fresh' : ''}>
                  <b>{f.label}</b>
                  <span className="mm-slow-a">= {f.a}</span>
                  <span className="mm-slow-t">{f.avg != null ? `${f.avg.toFixed(1)}s avg` : 'never right'}</span>
                  {f.missed > 0 && <span className="mm-slow-m">{f.missed} missed</span>}
                </li>
              ))}
            </ul>
          ) : <p className="mm-empty">Answer a few problems to see them here.</p>}
        </section>
        <section>
          <h3>last sprints · {set.name.toLowerCase()}</h3>
          <HistoryChart history={r.history} current={r.scored} />
        </section>
      </div>
      <p className="mm-more"><kbd>S</kbd> change set or format</p>
    </Overlay>
  );
}
