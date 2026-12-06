import { memo, useMemo } from 'react';
import { tokenize } from './highlight.js';
import { langById } from './snippets.js';

const LH = 1.75; // line height in em; caret and line highlight use the same unit

/** One code line; re-renders only when its status string or caret flags change. */
const Line = memo(function Line({ text, toks, st, hasNl, miss, caret }) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    const s = st.charCodeAt(i) - 48;
    out.push(
      <span key={i} className={`ct-c ct-t-${toks[i] || 'ws'} ct-s${s}${miss === i ? ' ct-miss' : ''}`}>{text[i]}</span>,
    );
  }
  if (hasNl) {
    const s = st.charCodeAt(text.length) - 48;
    const cls = `ct-nl ct-s${s}${miss === text.length ? ' ct-miss' : ''}${caret === text.length ? ' ct-nl-on' : ''}`;
    out.push(<span key="nl" className={cls}>↵</span>);
  }
  return <div className="ct-line">{out}</div>;
});

/** Editor-like panel: filename tab, gutter, coloured code, smooth caret and current-line highlight. */
export default function CodePanel({ run, panelRef, index, total, strict, demo }) {
  const { text, snippet } = run;
  const lang = langById(snippet.lang);
  const toks = useMemo(() => tokenize(text, snippet.lang), [text, snippet.lang]);
  const lines = useMemo(() => {
    const res = [];
    let start = 0;
    for (const l of text.split('\n')) {
      res.push({ start, text: l, toks: toks.slice(start, start + l.length) });
      start += l.length + 1;
    }
    return res;
  }, [text, toks]);

  let cur = 0;
  while (cur + 1 < lines.length && lines[cur + 1].start <= run.pos) cur++;
  const col = run.pos - lines[cur].start;
  const st = Array.from(run.st).join('');
  const typedPct = text.length ? (run.pos / text.length) * 100 : 0;

  return (
    <div className={`ct-editor${demo ? ' ct-demo' : ''}`} ref={panelRef} style={{ '--ct-lang': lang.color }}>
      <div className="ct-tabs">
        <div className="ct-dots"><i /><i /><i /></div>
        <div className="ct-tab"><span className="ct-tab-lang">{lang.short}</span>{snippet.title}</div>
        <div className="ct-tab-meta">
          <span className={`ct-mode ${strict ? 'strict' : 'forgiving'}`}>{strict ? 'strict' : 'forgiving'}</span>
          {total > 0 && <span className="ct-count">snippet {index + 1}/{total}</span>}
        </div>
      </div>
      <div className="ct-progress"><div style={{ transform: `scaleX(${typedPct / 100})` }} /></div>
      <div className="ct-body">
        <div className="ct-gutter">
          {lines.map((l, i) => <div key={i} className={i === cur ? 'on' : ''}>{i + 1}</div>)}
        </div>
        <div className="ct-code" data-pos={run.pos}>
          <div className="ct-hl" style={{ transform: `translateY(${cur * LH}em)` }} />
          {lines.map((l, i) => {
            const hasNl = i < lines.length - 1;
            const end = l.start + l.text.length + (hasNl ? 1 : 0);
            const miss = run.missPos >= l.start && run.missPos < end ? run.missPos - l.start : -1;
            return (
              <Line
                key={i} text={l.text} toks={l.toks}
                st={st.slice(l.start, end)} hasNl={hasNl} miss={miss} caret={i === cur ? col : -1}
              />
            );
          })}
          {!run.endAt && (
            <div className="ct-caret" style={{ transform: `translate(${col}ch, ${cur * LH}em)` }}>
              <i key={run.pos} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
