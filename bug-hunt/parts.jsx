import { memo, useMemo } from 'react';
import { tokenize } from './highlight.js';
import { CATS, LANGS, LANG_LABEL } from './snippets.js';

const EXT = { js: 'js', ts: 'ts', py: 'py', sql: 'sql' };

function Code({ text, lang }) {
  const toks = useMemo(() => tokenize(text, lang), [text, lang]);
  return toks.map((k, i) => (k.t === 'ws' || k.t === 'pun' || k.t === 'id'
    ? <span key={i} className={k.t === 'pun' ? 'bh-t-pun' : undefined}>{k.v}</span>
    : <span key={i} className={`bh-t-${k.t}`}>{k.v}</span>));
}

export function Pips({ n, max = 3 }) {
  return (
    <span className="bh-pips" title={`difficulty ${n}`}>
      {Array.from({ length: max }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}
    </span>
  );
}

/** The code window. picked/result only matter once the round is revealed. */
export const CodePanel = memo(function CodePanel({ snippet, revealed, picked, result, typed, cursor, onPick }) {
  const { lines, lang, bug, diff } = snippet;
  return (
    <div className={`bh-code ${revealed ? `bh-res-${result}` : ''}`}>
      <div className="bh-code-head">
        <span className="bh-dots"><i /><i /><i /></span>
        <span className="bh-file">snippet.{EXT[lang]}</span>
        <span className="bh-lang">{LANG_LABEL[lang]}</span>
        <Pips n={diff} />
      </div>
      <div className="bh-lines">
        {lines.map((text, i) => {
          const n = i + 1;
          let cls = 'bh-line';
          if (revealed) {
            if (n === bug) cls += result === 'ok' ? ' is-fixed' : ' is-bug';
            else if (n === picked) cls += ' is-wrong';
            else cls += ' is-dim';
          } else {
            if (typed && String(n).startsWith(typed)) cls += String(n) === typed ? ' is-typed' : ' is-maybe';
            if (cursor === n) cls += ' is-cursor';
          }
          return (
            <div key={i} className={cls} style={{ '--i': i }} onClick={revealed ? undefined : () => onPick(n)}>
              <span className="bh-num">{n}</span>
              <code className="bh-src"><Code text={text || ' '} lang={lang} /></code>
              {revealed && n === bug && <span className="bh-tag">{result === 'ok' ? 'squashed' : 'bug'}</span>}
              {revealed && n === picked && n !== bug && <span className="bh-tag bad">your pick</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
});

/** Right column while playing: the question and the typed line number. */
export function Ask({ count, typed, practice }) {
  return (
    <div className="bh-side bh-ask">
      <div className="bh-eyebrow">find the bug</div>
      <h3>Which line is wrong?</h3>
      <div className={`bh-typed ${typed ? 'on' : ''}`}>
        <span>line</span><b>{typed || '_'}</b>
      </div>
      <p className="bh-help">
        {count < 10
          ? <>Press <kbd>1</kbd>–<kbd>{count}</kbd> or click the line.</>
          : <>Press <kbd>1</kbd>–<kbd>9</kbd>, or two digits for 10–{count}. <kbd>1</kbd> then <kbd>Enter</kbd> picks line 1.</>}
      </p>
      <p className="bh-help dim">
        <kbd>↑</kbd> <kbd>↓</kbd> move · <kbd>Enter</kbd> pick{practice ? <> · <kbd>Q</kbd> finish</> : null}
      </p>
    </div>
  );
}

/** Right column after a pick: verdict, mini diff and the explanation. */
export function Explain({ snippet, result, picked, pts, last }) {
  const { lines, bug, fix, why, lang, cat } = snippet;
  const head = result === 'ok'
    ? <><b>Squashed!</b><em>+{pts}</em></>
    : result === 'timeout'
      ? <><b>Time&apos;s up</b><em>line {bug}</em></>
      : <><b>Not line {picked}</b><em>it was line {bug}</em></>;
  return (
    <div className={`bh-side bh-explain bh-${result}`}>
      <div className="bh-verdict">{head}</div>
      <span className="bh-cat">{CATS[cat]}</span>
      <div className="bh-diff">
        <div className="bh-del"><span>−</span><code><Code text={lines[bug - 1].trim()} lang={lang} /></code></div>
        <div className="bh-add"><span>+</span><code><Code text={fix.trim()} lang={lang} /></code></div>
      </div>
      <p className="bh-why">{renderWhy(why)}</p>
      <div className="bh-next"><kbd>Enter</kbd> {last ? 'see results' : 'next snippet'}</div>
    </div>
  );
}

/** `code` spans inside the explanation. */
function renderWhy(text) {
  return text.split(/(`[^`]+`)/).map((p, i) => (p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p));
}

/** Start-screen options: language filter and mode. */
export function Setup({ langs, practice, counts, onLang, onMode }) {
  return (
    <div className="bh-setup">
      <div className="bh-setup-row">
        {LANGS.map((l) => (
          <button key={l.id} className={`bh-chip ${langs.includes(l.id) ? 'on' : ''}`} onClick={(e) => { e.currentTarget.blur(); onLang(l.id); }}>
            <kbd>{l.key.toUpperCase()}</kbd>{l.label}<small>{counts[l.id]}</small>
          </button>
        ))}
      </div>
      <div className="bh-setup-row">
        <button className={`bh-mode ${!practice ? 'on' : ''}`} onClick={(e) => { e.currentTarget.blur(); onMode(false); }}>
          <b>Timed</b><small>3 lives · clock · score</small>
        </button>
        <button className={`bh-mode ${practice ? 'on' : ''}`} onClick={(e) => { e.currentTarget.blur(); onMode(true); }}>
          <b>Practice</b><small>no clock · just learn</small>
        </button>
      </div>
      <div className="bh-setup-hint"><kbd>J</kbd> <kbd>P</kbd> <kbd>S</kbd> languages · <kbd>M</kbd> mode</div>
    </div>
  );
}

/** Accuracy per bug category on the results card. */
export function CategoryBars({ rows }) {
  if (!rows.length) return null;
  return (
    <div className="bh-cats">
      {rows.map((r) => {
        const pct = Math.round((100 * r.ok) / r.total);
        return (
          <div key={r.cat} className="bh-cat-row">
            <span>{r.label}</span>
            <div className="bh-bar"><i style={{ width: `${pct}%` }} className={pct >= 67 ? 'good' : pct >= 34 ? 'mid' : 'bad'} /></div>
            <b>{r.ok}/{r.total}</b>
          </div>
        );
      })}
    </div>
  );
}
