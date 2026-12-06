import { memo, useEffect, useLayoutEffect, useReducer, useRef } from 'react';

const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

const Word = memo(function Word({ i, word, input, past, current }) {
  const n = Math.max(word.length, input ? input.length : 0);
  const chars = [];
  for (let j = 0; j < n; j++) {
    let cls = 'tc-ch', c = word[j];
    if (j >= word.length) { cls += ' extra'; c = input[j]; }
    else if (input != null && j < input.length) cls += input[j] === word[j] ? ' ok' : ' bad';
    else if (past) cls += ' missed';
    chars.push(<span key={j} className={cls}>{c}</span>);
  }
  const err = past && input !== word;
  return (
    <div className={`tc-word${err ? ' err' : ''}${current ? ' cur' : ''}${past ? ' past' : ''}`} data-i={i}>
      {chars}
    </div>
  );
});

/**
 * One-line "tape" of words: the caret stays put and the text slides under it.
 * Correct letters light up, wrong ones turn red, skipped letters blur out.
 */
export default function TypingTape({ st, focused = true, anchor = 0.4, className = '' }) {
  const box = useRef(null);
  const strip = useRef(null);
  const caret = useRef(null);
  const lastFirst = useRef(st.first);
  const [, rerender] = useReducer((x) => x + 1, 0);

  useEffect(() => {
    window.addEventListener('resize', rerender);
    return () => window.removeEventListener('resize', rerender);
  }, []);

  useLayoutEffect(() => {
    const el = strip.current;
    const cur = el?.querySelector(`[data-i="${st.wi}"]`);
    if (!cur) return;
    const letters = cur.querySelectorAll('.tc-ch');
    const n = st.input.length;
    let x;
    if (n < letters.length) x = letters[n].offsetLeft;
    else { const l = letters[letters.length - 1]; x = l.offsetLeft + l.offsetWidth; }
    const ax = Math.round(box.current.clientWidth * anchor);
    const jumped = lastFirst.current !== st.first; // rendered window shifted: move instantly
    lastFirst.current = st.first;
    el.style.transition = jumped ? 'none' : '';
    el.style.transform = `translateX(${ax - x}px)`;
    caret.current.style.left = `${ax}px`;
  });

  const end = Math.min(st.words.length, st.wi + 30);
  const items = [];
  for (let i = st.first; i < end; i++) {
    items.push(
      <Word
        key={i} i={i} word={st.words[i]}
        input={i < st.wi ? st.history[i] : i === st.wi ? st.input : null}
        past={i < st.wi} current={i === st.wi}
      />,
    );
  }

  return (
    <div className={`tc-wrap ${focused ? '' : 'blurred'} ${className}`}>
      <div className="tc-tape" ref={box}>
        <div className="tc-strip" ref={strip}>{items}</div>
        <div ref={caret} className={`tc-caret ${st.status === 'idle' ? 'blink' : ''}`} />
      </div>
      {!focused && <div className="tc-focus-msg">{coarse ? 'tap here to type' : 'click here to focus'}</div>}
    </div>
  );
}
