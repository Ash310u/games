import { MISSES_TO_END, MODES, showDuration } from './logic.js';
import Boxes from './Boxes.jsx';

const blanks = (n) => Array.from({ length: n }, () => '');

/** Everything inside the stage during a session: status line, boxes, feedback. */
export default function Stage({ state, typed }) {
  const { phase, mode, present, span, seq, showIdx, result, misses } = state;
  const n = seq.length || span;
  const backward = mode === 'bwd';

  let label = ' ', tone = '';
  if (phase === 'ready') { label = 'Get ready…'; tone = 'dim'; }
  else if (phase === 'show') { label = 'Memorize'; tone = 'watch'; }
  else if (phase === 'input') { label = backward ? 'Type it in reverse' : 'Type it back'; tone = 'turn'; }
  else if (phase === 'result') { label = result.ok ? 'Correct!' : 'Not quite'; tone = result.ok ? 'good' : 'bad'; }

  return (
    <div className={`nr-wrap is-${phase}`} data-phase={phase} data-span={span} data-mode={mode} data-present={present}>
      <div className={`nr-status is-${tone}`}>
        <div className="nr-label" key={label}>{label}</div>
        <div className="nr-meta">
          <span className="nr-pill">span {n}</span>
          <span className="nr-pill">{MODES[mode].name.toLowerCase()}</span>
          <span className="nr-misses" title="misses in a row" data-misses={misses}>
            {Array.from({ length: MISSES_TO_END }, (_, i) => <i key={i} className={i < misses ? 'on' : ''} />)}
          </span>
        </div>
      </div>

      <div className="nr-display">
        <Display state={state} typed={typed} n={n} />
      </div>

      <Footer state={state} />
    </div>
  );
}

function Display({ state, typed, n }) {
  const { phase, present, seq, showIdx, result } = state;

  if (phase === 'show' && present === 'all') {
    return (
      <div className="nr-show-all">
        <Boxes items={seq} tone="show" stagger label="show" />
        <div className="nr-timer"><i style={{ animationDuration: `${showDuration(seq.length)}ms` }} /></div>
      </div>
    );
  }
  if (phase === 'show' && present === 'seq') {
    return (
      <div className="nr-show-seq" data-show-idx={showIdx}>
        <div className={`nr-flash ${showIdx >= 0 ? 'is-on' : ''}`}>
          {showIdx >= 0 && <b key={showIdx}>{seq[showIdx]}</b>}
        </div>
        <div className="nr-seq-dots">
          {seq.map((_, i) => <i key={i} className={i < showIdx ? 'done' : i === showIdx ? 'on' : ''} />)}
        </div>
      </div>
    );
  }
  if (phase === 'input') {
    const chars = typed.split('');
    const items = blanks(n).map((_, i) => chars[i] ?? '');
    return <Boxes items={items} caret={chars.length} tone="input" label="input" />;
  }
  if (phase === 'result' && result.ok) {
    return <Boxes items={result.expected} marks={result.marks} tone="good" label="answer" />;
  }
  if (phase === 'result') {
    const yours = result.expected.map((_, i) => result.typed[i] ?? '');
    return (
      <div className="nr-compare">
        <div className="nr-compare-label">you typed</div>
        <Boxes items={yours} marks={result.marks} tone="yours" label="yours" />
        <div className="nr-compare-label">correct{state.mode === 'bwd' ? ' (reversed)' : ''}</div>
        <Boxes items={result.expected} marks={result.marks.map((m) => (m === 'ok' ? 'ok' : 'fix'))} tone="correct" label="correct" />
      </div>
    );
  }
  // ready (and the moment between rounds): empty placeholders
  return <Boxes items={blanks(n)} tone="ready" label="ready" />;
}

function Footer({ state }) {
  const { phase, result, mode, seq } = state;
  if (phase === 'result' && !result.ok) {
    let msg = 'Press Enter to try a new string at the same span';
    if (result.ending) msg = 'Three misses in a row: session over';
    else if (result.dropTo != null) msg = `Two misses in a row: span drops to ${result.dropTo}. Press Enter to continue`;
    return (
      <div className="nr-foot is-bad">
        {mode === 'bwd' && <span className="nr-shown">shown: <b>{seq.join('')}</b></span>}
        <span>{msg}</span>
      </div>
    );
  }
  if (phase === 'result') return <div className="nr-foot is-good">+1 span</div>;
  if (phase === 'input') return <div className="nr-foot">{MODES[mode].hint}</div>;
  return <div className="nr-foot"> </div>;
}
