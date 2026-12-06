import { useEffect, useState } from 'react';
import { WORDS } from './words.js';
import './preview.css';

// A fixed substitution (QWERTY order): a→q, b→w, c→e … no letter maps to itself.
const KEY = Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').map((p, i) => [p, 'qwertyuiopasdfghjklzxcvbnm'[i]]));
const INV = Object.fromEntries(Object.entries(KEY).map(([p, c]) => [c, p]));

const WANT = ['code', 'data', 'test'];
const LIST = WANT.filter((w) => WORDS.includes(w));
const PLAY = LIST.length === WANT.length ? LIST : WORDS.slice(0, 3);
const LETTERS = [...new Set(PLAY.join('').split('').map((p) => KEY[p]))].sort();
// Pairs given up front (C, D, T): every word still has a glowing unknown tile.
const START_KNOWN = ['c', 'd', 't'].map((p) => KEY[p]);
const DOTS = 5;

/** Scripted frames: each word enters, gets typed, then flips and adds its pairs to the key. */
function buildFrames() {
  const frames = [];
  let known = new Set(START_KNOWN);
  const log = [];
  PLAY.forEach((word, k) => {
    const base = { k, word, known, log: [...log], flipped: false, fresh: new Set() };
    frames.push({ ...base, typed: '', dur: 900 });
    for (let i = 1; i <= word.length; i++) frames.push({ ...base, typed: word.slice(0, i), dur: i === word.length ? 320 : 210 });
    const fresh = new Set([...word].map((p) => KEY[p]).filter((c) => !known.has(c)));
    known = new Set([...known, ...fresh]);
    log.push(true);
    const pts = word.length * 10 + (17 - k) * 5;
    frames.push({ ...base, typed: word, known, fresh, log: [...log], flipped: true, pts, dur: 1500 });
  });
  return frames;
}
const FRAMES = buildFrames();
const STILL = FRAMES.findIndex((f) => f.k === 1 && f.typed.length === 2);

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
  const count = LETTERS.filter((c) => f.known.has(c)).length;

  return (
    <div className={`pv-cr-root${active && !reduced ? '' : ' pv-cr-paused'}`}>
      <div className="pv-cr-top">
        <span className="pv-cr-round">round 1</span>
        <span className="pv-cr-dots">
          {Array.from({ length: DOTS }, (_, d) => (
            <i key={d} className={`pv-cr-dot${d < f.log.length ? ' ok' : d === f.k ? ' cur' : ''}`} />
          ))}
        </span>
        <span className="pv-cr-timer">
          <span key={f.k} className={`pv-cr-timer-fill${f.flipped ? ' stop' : ''}`} />
        </span>
      </div>

      <div className="pv-cr-center">
        <div key={f.k} className={`pv-cr-word${f.flipped ? ' flip' : ''}`}>
          {[...f.word].map((ch, n) => {
            const c = KEY[ch];
            const isKnown = f.known.has(c) && !f.fresh.has(c);
            const t = f.typed[n];
            return (
              <div className="pv-cr-col" key={n} style={{ '--d': `${n * 60}ms` }}>
                <div className={`pv-cr-tile ${isKnown ? 'known' : 'unknown'}`}>
                  <div className="pv-cr-face pv-cr-front">
                    <span className="pv-cr-ciph">{c.toUpperCase()}</span>
                    <small>{isKnown ? ch.toUpperCase() : '?'}</small>
                  </div>
                  <div className="pv-cr-face pv-cr-back">{ch.toUpperCase()}</div>
                </div>
                <div className={`pv-cr-slot${t ? ' filled' : ''}${!f.flipped && n === f.typed.length ? ' caret' : ''}${f.flipped ? ' right' : ''}`}>
                  {t ? t.toUpperCase() : ''}
                </div>
              </div>
            );
          })}
        </div>
        <div className="pv-cr-msg">
          {f.flipped
            ? <span key="ok" className="pv-cr-msg-ok">cracked <b>+{f.pts}</b></span>
            : <span className="pv-cr-msg-idle">type the decoded word</span>}
        </div>
      </div>

      <div className="pv-cr-key">
        <div className="pv-cr-key-head"><span>decoder key</span><b>{count}/{LETTERS.length}</b></div>
        <div className="pv-cr-pairs">
          {LETTERS.map((c) => {
            const k = f.known.has(c);
            return (
              <span key={c} className={`pv-cr-pair${k ? ' known' : ''}${f.fresh.has(c) ? ' fresh' : ''}`}>
                <b>{c.toUpperCase()}</b><i>→</i><span>{k ? INV[c].toUpperCase() : '?'}</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
