import { useEffect, useState } from 'react';
import { tokenize } from './highlight.js';
import './preview.css';

const SNIPS = [
  {
    file: 'snippet.js', lang: 'js', diff: 1, bug: 2, pick: 2, cat: 'off-by-one',
    lines: ['function last(items) {', '  const i = items.length;', '  return items[i];', '}'],
    fix: 'const i = items.length - 1;',
  },
  {
    file: 'snippet.py', lang: 'py', diff: 2, bug: 3, pick: 2, cat: 'integer division',
    lines: ['def average(values):', '    total = sum(values)', '    return total // len(values)', ''],
    fix: 'return total / len(values)',
  },
];
const TOKS = SNIPS.map((s) => s.lines.map((l) => tokenize(l || ' ', s.lang)));

/** Per snippet: appear, scan with the cursor, type the number, reveal. */
function buildFrames() {
  const out = [];
  SNIPS.forEach((s, k) => {
    out.push({ k, dur: 800 });
    for (let c = 1; c <= s.pick; c++) out.push({ k, cursor: c, dur: 420 });
    out.push({ k, cursor: s.pick, typed: true, dur: 260 });
    out.push({ k, revealed: true, dur: 2900 });
  });
  return out;
}
const FRAMES = buildFrames();
const STILL = FRAMES.findIndex((f) => f.k === 0 && f.revealed);

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [i, setI] = useState(reduced ? STILL : 0);

  useEffect(() => {
    if (!active || reduced) return undefined;
    const t = setTimeout(() => setI((n) => (n + 1) % FRAMES.length), FRAMES[i].dur);
    return () => clearTimeout(t);
  }, [active, reduced, i]);

  const f = FRAMES[i];
  const s = SNIPS[f.k];
  const ok = s.pick === s.bug;

  return (
    <div className={`pv-bh-root${active && !reduced ? '' : ' pv-bh-paused'}`}>
      <div className="pv-bh-top">
        <span className="pv-bh-level">level {f.k + 1}</span>
        <span className="pv-bh-timer"><span key={f.k} className={`pv-bh-fill${f.revealed ? ' stop' : ''}`} /></span>
      </div>
      <div className="pv-bh-main">
        <div key={f.k} className={`pv-bh-code${f.revealed && !ok ? ' shake' : ''}`}>
          <div className="pv-bh-head">
            <span className="pv-bh-dots"><i /><i /><i /></span>
            <span>{s.file}</span>
            <span className="pv-bh-pips">{[1, 2, 3].map((n) => <i key={n} className={n <= s.diff ? 'on' : ''} />)}</span>
          </div>
          <div className="pv-bh-lines">
            {s.lines.map((_, n) => {
              const ln = n + 1;
              let cls = 'pv-bh-line';
              if (f.revealed) cls += ln === s.bug ? (ok ? ' fixed' : ' bug') : ln === s.pick ? ' wrong' : ' dim';
              else if (f.cursor === ln) cls += f.typed ? ' typed' : ' cursor';
              return (
                <div key={n} className={cls} style={{ '--i': n }}>
                  <span className="pv-bh-num">{ln}</span>
                  <code>{TOKS[f.k][n].map((t, j) => <span key={j} className={`pv-bh-t-${t.t}`}>{t.v}</span>)}</code>
                </div>
              );
            })}
          </div>
        </div>

        {f.revealed ? (
          <div key={`r${f.k}`} className={`pv-bh-side ${ok ? 'ok' : 'bad'}`}>
            <div className="pv-bh-verdict"><b>{ok ? 'Squashed!' : `Not line ${s.pick}`}</b><em>{ok ? '+120' : `line ${s.bug}`}</em></div>
            <span className="pv-bh-cat">{s.cat}</span>
            <div className="pv-bh-diff">
              <div className="del">− <code>{s.lines[s.bug - 1].trim()}</code></div>
              <div className="add">+ <code>{s.fix}</code></div>
            </div>
          </div>
        ) : (
          <div key={`a${f.k}`} className="pv-bh-side">
            <span className="pv-bh-eyebrow">find the bug</span>
            <b className="pv-bh-q">Which line?</b>
            <div className={`pv-bh-typed${f.typed ? ' on' : ''}`}><span>line</span><b>{f.typed ? f.cursor : '_'}</b></div>
          </div>
        )}
      </div>
    </div>
  );
}
