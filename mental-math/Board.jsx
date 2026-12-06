import Problem from './Problem.jsx';

const sec = (ms) => `${(ms / 1000).toFixed(1)}s`;

/** The play area: timer, big problem, answer box, feedback and the recent-answer strip. */
export default function Board({ game, typed, barRef, sprint, setName }) {
  const wrong = game.phase === 'wrong';
  const last = game.last;
  const over = game.phase === 'over';
  return (
    <div className={`mm-board ${wrong ? 'is-wrong' : ''}`} data-phase={game.phase} data-answer={import.meta.env.DEV ? game.fact.a : undefined}>
      <div className="mm-top">
        <span className="mm-tag">{setName}</span>
        {sprint
          ? <div className="mm-timer"><div ref={barRef} className="mm-timer-fill" /></div>
          : <div className="mm-timer endless"><i /></div>}
        <span className="mm-tag dim">{sprint ? '60s sprint' : 'endless'}</span>
      </div>

      <div className="mm-center">
        <div key={game.id} className="mm-problem">
          <Problem q={game.fact.q} />
          <span className="mm-eq">=</span>
        </div>
        <div key={`a${game.id}`} className={`mm-answer ${wrong ? 'bad' : ''}`}>
          <span className="mm-typed">{typed}</span>
          {!wrong && !over && <i className="mm-caret" />}
          {!typed && !wrong && <span className="mm-ph">?</span>}
        </div>
        <div className="mm-feedback">
          {wrong && last && <span className="mm-fb bad">it's <b>{last.a}</b></span>}
          {!wrong && last?.ok && (
            <span key={last.id} className="mm-fb ok"><Problem q={last.q} /> = <b>{last.a}</b> · {sec(last.ms)}</span>
          )}
          {!wrong && !last && <span className="mm-fb idle">type the answer, it submits itself</span>}
          {!wrong && last && !last.ok && <span className="mm-fb idle">next one</span>}
        </div>
      </div>

      <div className="mm-strip">
        {game.log.slice(-14).map((l) => (
          <span key={l.id} className={`mm-pip ${l.ok ? 'ok' : 'bad'}`} title={`${l.q} = ${l.a}`}>
            {l.ok ? sec(l.ms) : '✕'}
          </span>
        ))}
      </div>
    </div>
  );
}
