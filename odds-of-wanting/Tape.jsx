const SHOW = 5;

function Line({ step }) {
  return (
    <div className="odw-line">
      {step.text}{step.prime && <em> (prime)</em>} {step.last ? '→' : '='} <b>{step.value}</b>
    </div>
  );
}

/**
 * The working-out window. Lines arrive at the bottom; older ones fade and
 * drop off the top, so it reads like a machine thinking out loud.
 */
export default function Tape({ steps, shown, result }) {
  if (!steps) {
    return <div className="odw-tape"><p className="odw-tape-hint">think of a yes / no question,<br />then smash the button</p></div>;
  }
  const from = Math.max(0, shown - (result ? SHOW - 2 : SHOW));
  const lines = steps.slice(from, shown);
  return (
    <div className="odw-tape" aria-live="polite">
      {lines.map((step, i) => {
        const age = lines.length - 1 - i;
        const now = age === 0 && !result;
        return (
          <div key={from + i} className={`odw-row age${Math.min(age + (result ? 1 : 0), 4)}${now ? ' now' : ''}`}>
            <Line step={step} />
          </div>
        );
      })}
      {result && (
        <>
          <div className="odw-row odw-final"><span>YES {result.yes}% · NO {result.no}%</span></div>
          <div className="odw-row odw-meta">{steps.length} steps · roll #{result.count}</div>
        </>
      )}
    </div>
  );
}
