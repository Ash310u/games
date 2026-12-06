import { memo, useEffect, useRef } from 'react';
import { CEIL_EVERY, chunkOf, orpIndex, STYLES } from './logic.js';

/** One word split around its optimal recognition point, pivot pinned to the centre. */
export function FlashWord({ word, className = '' }) {
  const k = orpIndex(word);
  return (
    <div className={`sr-word ${className}`} data-word={word}>
      <span className="sr-pre">{word.slice(0, k)}</span>
      <span className="sr-piv">{word[k]}</span>
      <span className="sr-post">{word.slice(k + 1)}</span>
    </div>
  );
}

function FlashView({ word, count }) {
  return (
    <div className="sr-window sr-flash">
      <i className="sr-tick top" />
      {count > 0 ? <div className="sr-count" key={count}>{count}</div> : <FlashWord word={word} />}
      <i className="sr-tick bottom" />
    </div>
  );
}

function ChunkView({ text, count }) {
  return (
    <div className="sr-window sr-chunk">
      {count > 0 ? <div className="sr-count" key={count}>{count}</div> : <div className="sr-chunk-text" data-word={text}>{text}</div>}
    </div>
  );
}

const Word = memo(function Word({ w, state, i }) {
  return <span className={`sr-gw ${state}`} data-i={i}>{w}</span>;
});

function GuidedView({ words, pos, count }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current?.querySelector('.sr-gw.cur');
    if (!el) return;
    const b = box.current;
    const top = el.offsetTop; // .sr-guided is the offsetParent
    if (top < b.scrollTop + 40 || top > b.scrollTop + b.clientHeight * 0.6) {
      b.scrollTo({ top: Math.max(0, top - b.clientHeight * 0.3), behavior: 'smooth' });
    }
  }, [pos]);

  const paras = [];
  words.forEach((t, i) => {
    (paras[t.p] ??= []).push(
      <Word key={i} i={i} w={t.w} state={count > 0 ? '' : i < pos ? 'past' : i === pos ? 'cur' : ''} />,
    );
  });
  return (
    <div className={`sr-guided ${count > 0 ? 'is-count' : ''}`} ref={box}>
      {paras.map((ws, p) => <p key={p}>{interleave(ws)}</p>)}
      {count > 0 && <div className="sr-guided-count" key={count}>{count}</div>}
    </div>
  );
}

const interleave = (nodes) => nodes.flatMap((n, i) => (i ? [' ', n] : [n]));

export default function Reader({ session, reader }) {
  const { words, style, chunkStarts } = session;
  const { pos, wpm, paused, count } = reader;
  const meta = STYLES.find((s) => s.id === style);
  const title = style === 'ceiling' ? 'Mixed passages' : session.passages[0].title;

  let view;
  if (style === 'guided') view = <GuidedView words={words} pos={pos} count={count} />;
  else if (style === 'chunks') {
    const c = chunkOf(chunkStarts, pos);
    const text = words.slice(chunkStarts[c], chunkStarts[c + 1] ?? words.length).map((t) => t.w).join(' ');
    view = <ChunkView text={text} count={count} />;
  } else view = <FlashView word={words[pos].w} count={count} />;

  const pct = (pos / words.length) * 100;

  return (
    <div className={`sr-reader is-${style} ${paused ? 'is-paused' : ''}`} data-pos={pos} data-wpm={wpm} data-paused={paused ? 1 : 0}>
      <div className="sr-reader-head">
        <span className="sr-chip">{meta.name}</span>
        <span className="sr-reader-title">{title}</span>
      </div>

      <div className="sr-view">
        {view}
        {paused && <div className="sr-paused"><b>Paused</b><span>Space to resume · ← rewind</span></div>}
      </div>

      {style === 'ceiling' ? <CeilingMeter wpm={wpm} pos={pos} /> : (
        <div className="sr-speed">
          <span className="sr-speed-num">{wpm}</span><span className="sr-speed-unit">wpm</span>
          <span className="sr-speed-keys"><kbd>↑</kbd><kbd>↓</kbd></span>
        </div>
      )}

      <div className="sr-progress">
        <div className="sr-bar"><i style={{ transform: `scaleX(${pct / 100})` }} /></div>
        <span className="sr-progress-n">{Math.min(pos + 1, words.length)} / {words.length}</span>
      </div>
    </div>
  );
}

function CeilingMeter({ wpm, pos }) {
  const into = (pos % CEIL_EVERY) / CEIL_EVERY;
  return (
    <div className="sr-ceil">
      <div className="sr-ceil-top">
        <span className="sr-speed-num" key={wpm}>{wpm}</span><span className="sr-speed-unit">wpm</span>
      </div>
      <div className="sr-ceil-next"><i style={{ transform: `scaleX(${into})` }} /></div>
      <div className="sr-ceil-hint">Press <kbd>Enter</kbd> the moment it gets too fast</div>
    </div>
  );
}
