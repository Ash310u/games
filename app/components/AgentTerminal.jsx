import { useEffect, useState } from 'react';

// A pretend agent swarm that never finishes, which is the whole point.
const TASKS = [
  ['agent-01', 'reading src/auth/session.ts'],
  ['agent-02', 'writing 14 tests for the parser'],
  ['agent-03', 'waiting on CI'],
  ['agent-04', 'refactoring the billing module'],
  ['agent-05', 'thinking about edge cases'],
  ['agent-06', 'opening a pull request'],
  ['agent-07', 'reviewing agent-04\'s diff'],
  ['agent-08', 'migrating the database schema'],
];
const SPIN = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';

export default function AgentTerminal() {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setT(40); return undefined; }
    const id = setInterval(() => setT((x) => x + 1), 120);
    return () => clearInterval(id);
  }, []);

  const shown = Math.min(TASKS.length, Math.floor(t / 6));
  const eta = Math.max(1, 9 * 60 - Math.floor(t / 8));
  return (
    <div className="at" aria-hidden="true">
      <div className="at-bar"><i /><i /><i /><span>~/project — swarm</span></div>
      <div className="at-body">
        <div className="at-line at-cmd"><span className="at-prompt">$</span> swarm run --agents 8 "ship the new onboarding"</div>
        {TASKS.slice(0, shown).map(([who, what], i) => {
          const done = (t + i * 13) % 97 < 18 && i % 3 === 1;
          return (
            <div className="at-line" key={who}>
              <span className={done ? 'at-ok' : 'at-spin'}>{done ? '✓' : SPIN[(t + i) % SPIN.length]}</span>
              <span className="at-who">{who}</span>
              <span className="at-what">{what}{done ? '' : '…'}</span>
            </div>
          );
        })}
        {shown === TASKS.length && (
          <>
            <div className="at-line at-eta">eta {Math.floor(eta / 60)}m {String(eta % 60).padStart(2, '0')}s · nothing for you to do</div>
            <div className="at-line at-cta">→ play a game while you wait <span className="at-caret" /></div>
          </>
        )}
      </div>
    </div>
  );
}
