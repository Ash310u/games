import { useEffect, useState } from 'react';
import { lex, charDiff } from './mutate.js';
import './preview.css';

// Two scripted puzzles: watch → type the line number → reveal the changed characters.
const PUZZLES = [
  {
    file: 'total.js', lang: 'js', line: 3, label: 'operator flip', tier: 2, pts: 185,
    left: ['function total(items) {', '  let sum = 0;', '  for (const it of items) {', '    sum += it.price;', '  }', '  return sum;'],
    changed: '    sum -= it.price;',
  },
  {
    file: 'search.py', lang: 'py', line: 2, label: 'boundary flip', tier: 3, pts: 240,
    left: ['def find(xs, key):', '    lo, hi = 0, len(xs)', '    while lo < hi:', '        mid = (lo + hi) // 2', '        if xs[mid] < key:', '            lo = mid + 1'],
    changed: '    while lo <= hi:',
  },
].map((p) => ({ ...p, right: p.left.map((l, i) => (i === p.line ? p.changed : l)), diff: charDiff(p.left[p.line], p.changed) }));

const FRAMES = PUZZLES.flatMap((_, k) => [
  { k, phase: 'play', dur: 2100 },
  { k, phase: 'typed', dur: 450 },
  { k, phase: 'reveal', dur: 1800 },
]);
const STILL = 2; // first puzzle, revealed

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Line({ text, lang, range }) {
  const out = [];
  let pos = 0;
  lex(text, lang).forEach((tok, t) => {
    const end = pos + tok.text.length;
    if (range && range[0] === range[1] && range[0] >= pos && range[0] < end) {
      const cut = range[0] - pos;
      if (cut) out.push(<span key={`${t}a`} className={`pv-ds-t-${tok.kind}`}>{tok.text.slice(0, cut)}</span>);
      out.push(<i key={`${t}c`} className="pv-ds-caret" />);
      out.push(<span key={`${t}b`} className={`pv-ds-t-${tok.kind}`}>{tok.text.slice(cut)}</span>);
    } else if (range && range[0] < end && range[1] > pos) {
      const [a, b] = [Math.max(range[0], pos) - pos, Math.min(range[1], end) - pos];
      out.push(<span key={`${t}a`} className={`pv-ds-t-${tok.kind}`}>{tok.text.slice(0, a)}</span>);
      out.push(<span key={`${t}m`} className={`pv-ds-t-${tok.kind} pv-ds-mark`}>{tok.text.slice(a, b)}</span>);
      out.push(<span key={`${t}b`} className={`pv-ds-t-${tok.kind}`}>{tok.text.slice(b)}</span>);
    } else {
      out.push(<span key={t} className={`pv-ds-t-${tok.kind}`}>{tok.text}</span>);
    }
    pos = end;
  });
  return out;
}

function Pane({ side, p, phase }) {
  const lines = side === 'a' ? p.left : p.right;
  const range = side === 'a' ? p.diff.a : p.diff.b;
  return (
    <div className="pv-ds-pane">
      <div className="pv-ds-head"><b>{side}/</b>{p.file}</div>
      <ol className="pv-ds-code">
        {lines.map((l, i) => {
          const hit = i === p.line && phase !== 'play';
          return (
            <li key={i} className={hit ? `is-${phase}` : ''}>
              <span className="pv-ds-num">{i + 1}</span>
              <code><Line text={l} lang={p.lang} range={hit && phase === 'reveal' ? range : null} /></code>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function Preview({ active }) {
  const [reduced] = useState(reducedMotion);
  const [i, setI] = useState(reduced ? STILL : 0);

  useEffect(() => {
    if (!active || reduced) return undefined;
    const t = setTimeout(() => setI((n) => (n + 1) % FRAMES.length), FRAMES[i].dur);
    return () => clearTimeout(t);
  }, [active, reduced, i]);

  const { k, phase } = FRAMES[i];
  const p = PUZZLES[k];

  return (
    <div className={`pv-ds-root is-${phase}${active && !reduced ? '' : ' pv-ds-paused'}`}>
      <div className="pv-ds-top">
        <span className="pv-ds-round">round {k + 4}</span>
        <span className="pv-ds-pips">{[1, 2, 3].map((t) => <i key={t} className={t <= p.tier ? 'on' : ''} />)}</span>
        <span className="pv-ds-timer"><i key={k} className={phase === 'play' ? '' : 'stop'} /></span>
      </div>
      <div className="pv-ds-panes" key={k}>
        <Pane side="a" p={p} phase={phase} />
        <Pane side="b" p={p} phase={phase} />
      </div>
      <div className="pv-ds-bottom">
        {phase === 'reveal' ? (
          <span className="pv-ds-verdict" key="v">
            <b>spotted</b> line {p.line + 1} <em>{p.label}</em> <strong>+{p.pts}</strong>
          </span>
        ) : (
          <span className="pv-ds-ask" key="a">
            changed line <span className={`pv-ds-input${phase === 'typed' ? ' has' : ''}`}>{phase === 'typed' ? p.line + 1 : ''}</span>
          </span>
        )}
      </div>
    </div>
  );
}
