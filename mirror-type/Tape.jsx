import { memo, useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { MODES, isReversed, modeOf, wordKind } from './modes.js';

const Word = memo(function Word({ i, word, input, past, current, kind, later }) {
  const n = Math.max(word.length, input ? input.length : 0);
  const chars = [];
  for (let j = 0; j < n; j++) {
    let cls = 'mt-ch', c = word[j];
    if (j >= word.length) { cls += ' extra'; c = input[j]; }
    else if (input != null && j < input.length) cls += input[j] === word[j] ? ' ok' : ' bad';
    else if (past) cls += ' missed';
    chars.push(<span key={j} className={cls}>{c}</span>);
  }
  const cls = ['mt-word', `k-${kind}`];
  if (past) cls.push('past', input === word ? 'right' : 'err');
  if (current) cls.push('cur');
  if (later) cls.push('later');
  return (
    <div className={cls.join(' ')} data-i={i} data-kind={kind} data-word={current ? word : undefined}>
      {chars}
    </div>
  );
});

/**
 * Distorted one-line word tape. The whole tape is rotated in 3D for the current
 * mode (so mode changes animate as a flip); per-word distortions handle
 * BACKWARDS and MIXED. The caret stays put and the text slides under it.
 */
export default function Tape({ st, anchor = 0.4 }) {
  const box = useRef(null);
  const strip = useRef(null);
  const caret = useRef(null);
  const lastFirst = useRef(st.first);
  const [, rerender] = useReducer((x) => x + 1, 0);

  useEffect(() => {
    window.addEventListener('resize', rerender);
    return () => window.removeEventListener('resize', rerender);
  }, []);

  const mode = modeOf(st.wi);
  const m = MODES[mode];

  useLayoutEffect(() => {
    const el = strip.current;
    const cur = el?.querySelector(`[data-i="${st.wi}"]`);
    if (!cur || !cur.firstChild) return;
    // Monospace: letter n sits at n * width, mirrored for right-to-left kinds.
    const chW = cur.firstChild.offsetWidth;
    const n = Math.min(st.input.length, cur.children.length);
    const local = isReversed(cur.dataset.kind) ? cur.offsetWidth - n * chW : n * chW;
    const x = cur.offsetLeft + local;
    const ax = Math.round(box.current.clientWidth * anchor);
    const jumped = lastFirst.current !== st.first;
    lastFirst.current = st.first;
    el.style.transition = jumped ? 'none' : '';
    el.style.transform = `translateX(${ax - x}px)`;
    caret.current.style.left = `${ax}px`;
  });

  const end = Math.min(st.words.length, st.wi + 24);
  const items = [];
  for (let i = st.first; i < end; i++) {
    const kind = wordKind(i, mode, st.seed);
    items.push(
      <Word
        key={i} i={i} word={st.words[i]} kind={kind}
        input={i < st.wi ? st.history[i] : i === st.wi ? st.input : null}
        past={i < st.wi} current={i === st.wi} later={modeOf(i) !== mode && i > st.wi}
      />,
    );
  }

  return (
    <div className="mt-scene">
      <div
        className="mt-tape" ref={box} data-mode={mode}
        style={{ '--rx': `${m.rx}deg`, '--ry': `${m.ry}deg`, '--rz': `${m.rz}deg` }}
      >
        <div className="mt-strip" ref={strip}>{items}</div>
        <div ref={caret} className={`mt-caret ${st.status === 'idle' ? 'blink' : ''}`} />
      </div>
    </div>
  );
}

