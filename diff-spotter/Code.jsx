import { memo } from 'react';
import { lex } from './mutate.js';

/**
 * Split a line into highlighted pieces. When `range` is given, the characters in
 * [from, to) are wrapped as the changed part; an empty range becomes a caret.
 */
function pieces(line, lang, range) {
  const out = [];
  let pos = 0;
  const [from, to] = range ?? [-1, -1];
  const caret = range && from === to;
  lex(line, lang).forEach((tok) => {
    const end = pos + tok.text.length;
    const cuts = [pos, end];
    if (range && !caret) [from, to].forEach((c) => { if (c > pos && c < end) cuts.push(c); });
    if (caret && from > pos && from < end) cuts.push(from);
    cuts.sort((a, b) => a - b);
    for (let k = 0; k < cuts.length - 1; k++) {
      const [a, b] = [cuts[k], cuts[k + 1]];
      if (caret && a === from) out.push({ caret: true });
      out.push({ text: tok.text.slice(a - pos, b - pos), kind: tok.kind, mark: range && !caret && a >= from && b <= to });
    }
    pos = end;
  });
  if (caret && from === line.length) out.push({ caret: true });
  return out;
}

export function CodeLine({ text, lang, range }) {
  if (!text) return <span className="ds-empty"> </span>;
  return pieces(text, lang, range).map((p, i) => (p.caret
    ? <i key={i} className="ds-caret" />
    : <span key={i} className={`ds-t-${p.kind}${p.mark ? ' ds-mark' : ''}`}>{p.text}</span>));
}

/**
 * One side of the diff. `status[i]` is '' | 'answer' | 'wrong' and `range` marks
 * the changed characters on the answer line once revealed.
 */
export const CodePane = memo(function CodePane({ side, file, lang, lines, status, range, revealed, hover, onPick, onHover }) {
  return (
    <div className={`ds-pane ds-pane-${side}`}>
      <div className="ds-pane-head">
        <span className="ds-side">{side === 'a' ? 'a/' : 'b/'}</span>
        <span className="ds-file">{file}</span>
        <span className="ds-lang">{lang}</span>
      </div>
      <ol className="ds-code">
        {lines.map((line, i) => {
          const st = status[i] ?? '';
          return (
            <li
              key={i}
              className={`ds-line${st ? ` is-${st}` : ''}${hover === i ? ' is-hover' : ''}`}
              onMouseDown={(e) => { e.preventDefault(); onPick(i + 1); }}
              onMouseEnter={() => onHover(i)}
              onMouseLeave={() => onHover(-1)}
            >
              <span className="ds-num">{i + 1}</span>
              <code className="ds-text">
                <CodeLine text={line} lang={lang} range={revealed && st === 'answer' ? range : null} />
              </code>
            </li>
          );
        })}
      </ol>
    </div>
  );
});
