import { useEffect, useState } from 'react';
import { scoreWord, lastLetter } from './rules.js';
import './preview.css';

const SEED = 'rocket';
// Each word starts with the previous word's last letter.
const WORDS = ['tiger', 'river', 'robot', 'tunnel'];
// Extra thinking time before typing (ms), so the timer bar visibly drains on one turn.
const HESITATE = [0, 200, 1500, 100];

/** Scripted frames: required letter pops, a word is typed, it joins the chain with a "+N" pop. */
function buildFrames() {
  const frames = [];
  let chain = [SEED];
  let pop = null;
  WORDS.forEach((word, t) => {
    const base = { chain, turn: t, pop };
    frames.push({ ...base, typed: '', dur: 650 + HESITATE[t] });
    for (let i = 1; i <= word.length; i++) frames.push({ ...base, typed: word.slice(0, i), dur: i === word.length ? 260 : 140 });
    const { points, tags } = scoreWord(word, t + 1);
    chain = [...chain, word];
    pop = { id: t, points, tags };
  });
  frames.push({ chain, turn: WORDS.length, pop, typed: '', dur: 1500 });
  return frames;
}
const FRAMES = buildFrames();
const STILL = FRAMES.findIndex((f) => f.turn === 2 && f.typed.length === 3);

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
  const required = lastLetter(f.chain[f.chain.length - 1]);

  return (
    <div className={`pv-wc-root${active && !reduced ? '' : ' pv-wc-paused'}`}>
      <div className="pv-wc-trail">
        <div className="pv-wc-trail-inner">
          {f.chain.map((word, n) => (
            <div className={`pv-wc-link${n > 0 && n === f.chain.length - 1 ? ' grow' : ''}`} key={word}>
              {n > 0 && <span className="pv-wc-joint" />}
              <Chip word={word} seed={n === 0} newest={n === f.chain.length - 1} />
            </div>
          ))}
        </div>
      </div>

      <div className="pv-wc-center">
        <div className="pv-wc-label">next word starts with</div>
        <div className="pv-wc-letter" key={f.chain.length}>{required.toUpperCase()}</div>
        <div className="pv-wc-input">
          {f.typed ? f.typed : <span className="pv-wc-ghost">{required}</span>}
          <span className="pv-wc-caret" />
          {f.pop && (
            <div className="pv-wc-pop" key={f.pop.id}>
              <b>+{f.pop.points}</b>
              {f.pop.tags.map((t) => <span key={t}>{t}</span>)}
            </div>
          )}
        </div>
        <div className="pv-wc-timer">
          <div className={`pv-wc-timer-fill${f.turn >= WORDS.length ? ' done' : ''}`} key={f.chain.length} />
        </div>
      </div>
    </div>
  );
}

function Chip({ word, seed, newest }) {
  const head = seed ? '' : word[0];
  const mid = word.slice(seed ? 0 : 1, -1);
  return (
    <span className={`pv-wc-chip${seed ? ' seed' : ''}${newest ? ' newest' : ''}`}>
      {head && <b className="pv-wc-chip-head">{head}</b>}
      {mid}
      <b className="pv-wc-chip-tail">{word[word.length - 1]}</b>
    </span>
  );
}
