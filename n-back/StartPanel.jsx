import NChart from './NChart.jsx';

// Worked 2-back example: square positions and letters for five steps.
const EX = [
  { pos: 0, letter: 'T' },
  { pos: 4, letter: 'K' },
  { pos: 0, letter: 'T' },
  { pos: 8, letter: 'R' },
  { pos: 0, letter: 'K' },
];

function MiniGrid({ pos, letter }) {
  return (
    <span className="nb-mini">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} className={i === pos ? 'on' : ''}>{i === pos && letter ? letter : ''}</i>
      ))}
    </span>
  );
}

function Example({ dual }) {
  return (
    <div className="nb-example">
      <div className="nb-example-head">2-back: press when it matches <b>2 steps ago</b></div>
      <div className="nb-example-row">
        {EX.map((s, i) => {
          const pm = i >= 2 && EX[i - 2].pos === s.pos;
          const lm = dual && i >= 2 && EX[i - 2].letter === s.letter;
          return (
            <div key={i} className={`nb-ex-step ${pm || lm ? 'is-match' : ''}`}>
              <span className="nb-ex-num">{i + 1}</span>
              <MiniGrid pos={s.pos} letter={dual ? s.letter : null} />
              <span className="nb-ex-keys">
                {pm && <kbd>A</kbd>}
                {lm && <kbd>L</kbd>}
                {!pm && !lm && <em>{i < 2 ? '·' : '–'}</em>}
              </span>
            </div>
          );
        })}
      </div>
      <div className="nb-example-note">
        {dual
          ? 'Step 3: same square and same letter as step 1 → A and L. Step 5: same square as step 3, new letter → only A.'
          : 'Steps 3 and 5 light the same square as two steps earlier → press A. Steps 1–2 have nothing to compare yet.'}
      </div>
    </div>
  );
}

function Segmented({ label, hint, options, value, onPick }) {
  return (
    <div className="nb-setting">
      <div className="nb-setting-label">{label} <span>{hint}</span></div>
      <div className="nb-seg">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            tabIndex={-1}
            className={o.value === value ? 'on' : ''}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(o.value)}
            data-value={o.value}
          >{o.label}</button>
        ))}
      </div>
    </div>
  );
}

/** Start-screen body: how-to, worked example, start N and mode pickers, history. */
export default function StartPanel({ startN, mode, best, history, onConfigure }) {
  const dual = mode === 'dual';
  return (
    <div className="nb-start">
      <div className="nb-start-col">
        <ul className="nb-howto">
          <li>A square lights up in the 3×3 grid every 2.5 s{dual ? ', with a letter inside' : ''}.</li>
          <li>Press <kbd>A</kbd> when the square is where it was <b>N</b> steps ago.{dual && <> Press <kbd>L</kbd> when the letter matches N steps ago.</>}</li>
          <li>Score ≥ 80% → N goes up. Under 50% → N goes down. Blocks keep coming until you stop.</li>
        </ul>
        <Example dual={dual} />
      </div>
      <div className="nb-start-col">
        <Segmented
          label="Start at"
          hint={<><kbd>1</kbd>–<kbd>4</kbd></>}
          options={[1, 2, 3, 4].map((n) => ({ value: n, label: `${n}-back` }))}
          value={startN}
          onPick={(v) => onConfigure({ startN: v })}
        />
        <Segmented
          label="Mode"
          hint={<kbd>M</kbd>}
          options={[{ value: 'single', label: 'single · squares' }, { value: 'dual', label: 'dual · + letters' }]}
          value={mode}
          onPick={(v) => onConfigure({ mode: v })}
        />
        <div className="nb-best-line">best held in {mode}: <b>{best ? `${best}-back` : '–'}</b></div>
        <NChart entries={history} />
      </div>
    </div>
  );
}
