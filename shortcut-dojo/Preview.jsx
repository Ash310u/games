import { useEffect, useState } from 'react';
import './preview.css';

// Scripted demo: a combo done right, a Vim sequence typed key by key, then a miss
// that reveals the answer. Each frame is [delayMs, view].
const ITEMS = [
  { pack: 'VS Code', act: 'Open the Command Palette', keys: [['Ctrl', 'Shift', 'P']], ok: true, time: '0.82s' },
  { pack: 'Vim', act: 'Change the whole word under the cursor', keys: [['c'], ['i'], ['w']], ok: true, time: '1.14s' },
  { pack: 'Terminal', act: 'Move back one word', keys: [['Ctrl', 'B']], ok: false, answer: [['Alt', 'B']] },
];
const DONE_BEFORE = ['clean', 'clean', 'hinted'];

function buildFrames() {
  const out = [];
  ITEMS.forEach((item, i) => {
    out.push([i ? 0 : 200, { i, n: 0, st: 'ask' }]);
    item.keys.forEach((_, k) => out.push([k ? 300 : 750, { i, n: k + 1, st: 'ask' }]));
    out.push([item.ok ? 90 : 60, { i, n: item.keys.length, st: item.ok ? 'ok' : 'miss' }]);
    out.push([item.ok ? 1500 : 2200, null]); // hold
  });
  return out;
}
const FRAMES = buildFrames();
const STATIC = FRAMES.find(([, v]) => v?.i === 0 && v.st === 'ok')[1];

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Stroke({ caps, tone }) {
  return (
    <span className={`pv-sd-stroke ${tone}`}>
      {caps.map((c, i) => <b key={i} className={c.length > 1 ? 'wide' : ''}>{c}</b>)}
    </span>
  );
}

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [k, setK] = useState(0);

  useEffect(() => {
    if (!active || reduced) return undefined;
    const next = (k + 1) % FRAMES.length;
    const id = setTimeout(() => setK(next), FRAMES[next][0] || 1);
    return () => clearTimeout(id);
  }, [active, reduced, k]);

  // A hold frame keeps showing the last real view.
  let view = STATIC;
  if (!reduced) for (let j = k; j >= 0; j--) if (FRAMES[j][1]) { view = FRAMES[j][1]; break; }
  const item = ITEMS[view.i];
  const results = [...DONE_BEFORE, ...ITEMS.map((it, j) => (j < view.i || (j === view.i && view.st !== 'ask') ? (it.ok ? 'clean' : 'missed') : ''))];
  const pressed = item.keys.slice(0, view.n);

  return (
    <div className={`pv-sd-root${active ? '' : ' pv-sd-paused'}`}>
      <div className="pv-sd-track">
        {Array.from({ length: 9 }, (_, j) => (
          <i key={j} className={`${results[j] ?? ''}${j === DONE_BEFORE.length + view.i ? ' cur' : ''}`} />
        ))}
      </div>

      <div className="pv-sd-card" key={view.i} data-st={view.st}>
        <span className="pv-sd-chip">{item.pack}</span>
        <div className="pv-sd-act">{item.act}</div>

        <div className="pv-sd-input">
          {pressed.map((caps, j) => (
            <Stroke key={j} caps={caps} tone={view.st === 'ok' ? 'good' : view.st === 'miss' ? 'bad' : 'on'} />
          ))}
          {view.st === 'ask' && <span className="pv-sd-caret" />}
        </div>

        <div className="pv-sd-fb">
          {view.st === 'ok' && <b className="pv-sd-time">✓ {item.time}</b>}
          {view.st === 'miss' && (
            <span className="pv-sd-answer">
              <small>answer</small>
              {item.answer.map((caps, j) => <Stroke key={j} caps={caps} tone="answer" />)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
