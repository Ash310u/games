import { memo, useEffect, useLayoutEffect, useReducer, useRef } from 'react';

const Word = memo(function Word({ i, word, input, past, current }) {
  const n = Math.max(word.length, input ? input.length : 0);
  const chars = [];
  for (let j = 0; j < n; j++) {
    let cls = 'ch', c = word[j];
    if (j >= word.length) { cls += ' extra'; c = input[j]; }
    else if (input != null && j < input.length) cls += input[j] === word[j] ? ' ok' : ' bad';
    else if (past) cls += ' missed';
    chars.push(<span key={j} className={cls}>{c}</span>);
  }
  const err = past && input !== word;
  return (
    <div className={`word${err ? ' err' : ''}${current ? ' cur' : ''}${past ? ' past' : ''}`} data-i={i}>
      {chars}
    </div>
  );
});

const ANCHOR = 0.4; // caret sits at 40% of the line; text slides under it (tape mode)

export default function TypingArea({ st, focused }) {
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
    const letters = cur.querySelectorAll('.ch');
    const n = st.input.length;
    let x;
    if (n < letters.length) x = letters[n].offsetLeft;
    else { const l = letters[letters.length - 1]; x = l.offsetLeft + l.offsetWidth; }
    const anchor = Math.round(box.current.clientWidth * ANCHOR);
    const jumped = lastFirst.current !== st.first; // rendered window shifted: move instantly
    lastFirst.current = st.first;
    el.style.transition = jumped ? 'none' : '';
    el.style.transform = `translateX(${anchor - x}px)`;
    caret.current.style.left = `${anchor}px`;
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
    <div className={`words-wrap ${focused ? '' : 'blurred'}`}>
      <div className="tape" ref={box}>
        <div className="strip" ref={strip}>{items}</div>
        <div ref={caret} className={`caret ${st.status === 'idle' ? 'blink' : ''}`} />
      </div>
      {!focused && <div className="focus-msg">click here to focus</div>}
    </div>
  );
}
