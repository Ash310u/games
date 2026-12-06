import { useEffect, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useRaf, useTextInput, pick, sfx } from '../kit/index.js';
import { loadDictionary, SEEDS } from './dictionary.js';
import { PENALTY, turnTime, lastLetter, rejectReason, scoreWord } from './rules.js';
import ChainTrail from './ChainTrail.jsx';
import './word-chain.css';

const ACCENT = '#34d399';
const RESTART_GUARD_MS = 700;

export default function WordChain({ backHref }) {
  const [dict, setDict] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [phase, setPhase] = useState('ready'); // ready | playing | over
  const [chain, setChain] = useState([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [longest, setLongest] = useState('');
  const [tenths, setTenths] = useState(turnTime(0) * 10);
  const [error, setError] = useState(null); // { id, reason }
  const [pop, setPop] = useState(null); // { id, points, tags }
  const [newBest, setNewBest] = useState(false);
  const [best, recordBest] = useBest('word-chain');

  // Per-frame / cross-callback state lives in refs.
  const g = useRef({ time: 0, turn: 0, used: new Set(), score: 0, streak: 0, live: false, overAt: 0, chain: [] });
  const barRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadDictionary().then((d) => alive && setDict(d), () => alive && setLoadError(true));
    return () => { alive = false; };
  }, []);

  const required = chain.length ? lastLetter(chain[chain.length - 1].word) : '';

  const input = useTextInput({
    maxLength: 24,
    onChange: (v) => v && sfx.tick(),
    onSubmit: (word) => submit(word),
  });

  function start() {
    const seeds = SEEDS.filter((w) => dict.has(w));
    const seed = pick(seeds);
    const s = g.current;
    s.used = new Set([seed]);
    s.chain = [{ word: seed, points: 0 }];
    s.score = 0; s.streak = 0; s.live = true;
    s.turn = s.time = turnTime(0);
    setChain(s.chain);
    setScore(0); setStreak(0); setLongest(''); setTenths(Math.ceil(s.time * 10));
    setError(null); setPop(null); setNewBest(false);
    input.clear();
    setPhase('playing');
    sfx.pop();
  }

  function endGame() {
    const s = g.current;
    if (!s.live) return; // rAF may fire again before React commits the phase change
    s.live = false;
    s.time = 0;
    s.overAt = performance.now();
    setTenths(0);
    setNewBest(recordBest(s.score));
    setPhase('over');
    sfx.lose();
  }

  function submit(raw) {
    const s = g.current;
    if (!s.live) return;
    const word = raw.toLowerCase();
    const req = lastLetter(s.chain[s.chain.length - 1].word);
    const reason = rejectReason(word, req, s.used, dict);
    if (reason) {
      s.streak = 0;
      s.time -= PENALTY;
      setStreak(0);
      setError({ id: performance.now(), reason });
      input.clear();
      sfx.bad();
      if (s.time <= 0) endGame();
      return;
    }
    s.streak += 1;
    const { points, tags } = scoreWord(word, s.streak);
    s.score += points;
    s.used.add(word);
    s.chain = [...s.chain, { word, points }];
    s.turn = s.time = turnTime(s.chain.length - 1);
    setChain(s.chain);
    setScore(s.score);
    setStreak(s.streak);
    setLongest((l) => (word.length > l.length ? word : l));
    setError(null);
    setPop({ id: performance.now(), points, tags });
    input.clear();
    sfx.ok();
  }

  useRaf((dt) => {
    const s = g.current;
    if (!s.live) return;
    s.time -= dt;
    const frac = Math.max(0, s.time / s.turn);
    const bar = barRef.current;
    if (bar) {
      bar.style.transform = `scaleX(${frac})`;
      bar.dataset.level = frac < 0.25 ? 'low' : frac < 0.5 ? 'mid' : 'ok';
    }
    const t = Math.max(0, Math.ceil(s.time * 10));
    setTenths((prev) => (prev === t ? prev : t));
    if (s.time <= 0) endGame();
  }, phase === 'playing');

  const onKey = (e) => {
    if (phase === 'playing') { input.handleKey(e); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (dict && performance.now() - g.current.overAt > RESTART_GUARD_MS) start();
    }
  };

  const secs = (tenths / 10).toFixed(1);
  const stats = [
    { label: 'score', value: score, tone: 'accent' },
    { label: 'words', value: Math.max(0, chain.length - 1) },
    { label: 'longest', value: longest || '–' },
    { label: 'time', value: `${secs}s`, tone: phase === 'playing' && tenths <= 30 ? 'bad' : undefined },
    { label: 'best', value: best ?? '–' },
  ];
  const hints = [
    <><kbd>a–z</kbd> type</>,
    <><kbd>Enter</kbd> / <kbd>Space</kbd> submit</>,
    <><kbd>Backspace</kbd> erase</>,
  ];

  return (
    <GameShell title="Word Chain" accent={ACCENT} backHref={backHref} stats={stats} hints={hints} onKey={onKey}>
      <div className="wc-board">
        <ChainTrail chain={chain} />
        <div className="wc-center">
          <div className="wc-label">next word starts with</div>
          <div className="wc-letter" key={chain.length}>{required ? required.toUpperCase() : '?'}</div>
          <WordInput key={error?.id ?? 'in'} value={input.value} required={required} error={error} />
          <div className="wc-timer">
            <div className="wc-timer-fill" ref={barRef} />
            {error && <span className="wc-penalty" key={error.id}>−{PENALTY}s</span>}
          </div>
          <div className="wc-msg">
            {error
              ? <span className="wc-reason" key={error.id}>{error.reason}</span>
              : streak >= 2 && <span className="wc-streak">streak ×{streak}</span>}
          </div>
          {pop && <ScorePop key={pop.id} pop={pop} />}
        </div>
      </div>

      {phase === 'ready' && (
        <Overlay
          eyebrow="word game"
          title="Word Chain"
          text={dict ? null : loadError ? 'Could not load the dictionary. Reload to try again.' : 'Loading dictionary…'}
          bullets={[
            'Each word must start with the last letter of the previous one.',
            'Real English words, 3+ letters, no repeats.',
            'Beat the shrinking timer. A wrong word costs 1.5s.',
            'Long words, rare letters (q x z j k) and streaks score extra.',
          ]}
          action={dict ? 'Press Enter to start' : null}
          onAction={start}
        />
      )}
      {phase === 'over' && (
        <Overlay
          eyebrow={newBest ? 'new best!' : 'out of time'}
          title={newBest ? 'New best score' : 'Chain broken'}
          text={required ? `Time ran out on ${required.toUpperCase()}.` : null}
          stats={[
            { label: 'score', value: score, big: true },
            { label: 'chain', value: Math.max(0, chain.length - 1) },
            { label: 'longest', value: longest || '–' },
            { label: 'best', value: best ?? score },
          ]}
          action="Press Enter to play again"
          onAction={start}
        />
      )}
    </GameShell>
  );
}

function WordInput({ value, required, error }) {
  const off = value && required && value[0] !== required;
  return (
    <div className={`wc-input${off ? ' off' : ''}${error ? ' shake' : ''}`}>
      {value ? value : <span className="wc-ghost">{required}</span>}
      <span className="wc-caret" />
    </div>
  );
}

function ScorePop({ pop }) {
  return (
    <div className="wc-pop">
      <b>+{pop.points}</b>
      {pop.tags.map((t) => <span key={t}>{t}</span>)}
    </div>
  );
}
