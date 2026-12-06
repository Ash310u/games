import { useEffect, useState } from 'react';
import './preview.css';

// Scripted loop: a Flash read speeds up word by word, then a results chip lands.
const WORDS = 'A cache is a small, fast memory that sits in front of a large, slow one. When a program asks for data, the cache checks first.'.split(' ');
const START_WPM = 300, END_WPM = 420;
const RESULT_AT = WORDS.length;
const STEPS = WORDS.length + 1; // last step = results card
const RESULT_MS = 2600;

// Optimal recognition point (same rule as the game, inlined to keep the preview light).
const orpIndex = (w) => { const n = w.replace(/[^a-z]/gi, '').length; return n <= 1 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : 3; };
const wpmAt = (i) => Math.round((START_WPM + ((END_WPM - START_WPM) * i) / (WORDS.length - 1)) / 10) * 10;
const delayAt = (i) => (60000 / wpmAt(i)) * (/[.,]$/.test(WORDS[i]) ? 1.7 : 1) * 0.9;

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const STILL = 4; // "small," mid-read

export default function Preview({ active }) {
  const [i, setI] = useState(() => (reduced() ? STILL : 0));

  useEffect(() => {
    if (!active || reduced()) return undefined;
    let timer = 0;
    let cur = 0;
    const next = () => {
      const ms = cur >= RESULT_AT ? RESULT_MS : delayAt(cur);
      timer = setTimeout(() => {
        cur = (cur + 1) % STEPS;
        setI(cur);
        next();
      }, ms);
    };
    setI(0);
    next();
    return () => clearTimeout(timer);
  }, [active]);

  const done = i >= RESULT_AT;
  const word = WORDS[Math.min(i, WORDS.length - 1)];
  const k = orpIndex(word);
  const wpm = wpmAt(Math.min(i, WORDS.length - 1));

  return (
    <div className={`pv-sr-root ${done ? 'is-done' : ''}`}>
      <div className="pv-sr-head"><span className="pv-sr-chip">flash</span><span>How a Cache Remembers</span></div>
      <div className="pv-sr-window">
        <i className="pv-sr-tick top" /><i className="pv-sr-tick bottom" />
        <div className="pv-sr-word" key={i}>
          <span className="pv-sr-pre">{word.slice(0, k)}</span>
          <span className="pv-sr-piv">{word[k]}</span>
          <span className="pv-sr-post">{word.slice(k + 1)}</span>
        </div>
        {done && (
          <div className="pv-sr-result">
            <span className="pv-sr-eyebrow">new best!</span>
            <b>360</b><span>effective wpm</span>
            <em><i>✓</i><i>✓</i><i>✓</i>100% understood</em>
          </div>
        )}
      </div>
      <div className="pv-sr-foot">
        <span className="pv-sr-wpm"><b>{wpm}</b> wpm</span>
        <span className="pv-sr-bar"><i style={{ transform: `scaleX(${done ? 1 : i / WORDS.length})` }} /></span>
      </div>
    </div>
  );
}
