import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useTextInput, sfx } from '../kit/index.js';
import { displayMs, makePrompt, letterCount, matches } from './words.js';
import Reveal from './Reveal.jsx';
import './ghost-keys.css';

const LIVES = 3;
const PER_LEVEL = 3;
const RIGHT_PAUSE = 650;
const WRONG_PAUSE = 1300;

const fresh = () => ({
  phase: 'ready', // ready | show | input | right | wrong | over
  prompt: '', round: 0, ms: 0,
  level: 1, score: 0, lives: LIVES, streak: 0, correct: 0,
  longest: '', gained: 0, levelUp: false, typed: '', newBest: false,
});

/** Font size so the prompt always fits the stage on one line. */
const sizeFor = (text) => Math.round(Math.min(96, 980 / Math.max(6, text.length) / 0.62));

export default function GhostKeys({ backHref }) {
  const [s, setS] = useState(fresh);
  const sRef = useRef(s);
  const timer = useRef(0);
  const [best, record] = useBest('ghost-keys');

  const update = useCallback((patch) => {
    sRef.current = { ...sRef.current, ...patch };
    setS(sRef.current);
  }, []);
  const later = (fn, ms) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };
  useEffect(() => () => clearTimeout(timer.current), []);

  const input = useTextInput({
    allow: /^[a-z0-9]$/i, submitKeys: ['Enter'], lowercase: false,
    maxLength: 24, onSubmit: (v) => submit(v),
  });

  function nextWord() {
    const { level, prompt, round } = sRef.current;
    const text = makePrompt(level, prompt);
    const ms = displayMs(level);
    input.clear();
    update({ phase: 'show', prompt: text, ms, round: round + 1, levelUp: false });
    later(() => update({ phase: 'input' }), ms);
  }

  function start() {
    sRef.current = fresh();
    nextWord();
  }

  function submit(typed) {
    const g = sRef.current;
    if (g.phase !== 'input') return;
    if (matches(typed, g.prompt)) {
      const gained = letterCount(g.prompt) * g.level;
      const correct = g.correct + 1;
      const level = 1 + Math.floor(correct / PER_LEVEL);
      const levelUp = level > g.level;
      levelUp ? sfx.win() : sfx.ok();
      update({
        phase: 'right', score: g.score + gained, gained, correct, level, levelUp,
        streak: g.streak + 1,
        longest: letterCount(g.prompt) > letterCount(g.longest) ? g.prompt : g.longest,
      });
      later(nextWord, levelUp ? RIGHT_PAUSE + 350 : RIGHT_PAUSE);
    } else {
      const lives = g.lives - 1;
      sfx.bad();
      update({ phase: 'wrong', lives, streak: 0, typed });
      later(() => (lives > 0 ? nextWord() : gameOver()), WRONG_PAUSE);
    }
  }

  function gameOver() {
    const newBest = record(sRef.current.score);
    newBest ? sfx.win() : sfx.lose();
    update({ phase: 'over', newBest });
  }

  function onKey(e) {
    const { phase, prompt } = sRef.current;
    if (phase === 'ready' || phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      return;
    }
    if (phase !== 'input') {
      // Locked while the word is visible or feedback is showing.
      if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace') e.preventDefault();
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      const v = input.value;
      const wantSpace = (prompt.split(' ').length - 1) > (v.split(' ').length - 1);
      if (wantSpace && v && !v.endsWith(' ')) input.setValue(v + ' ');
      else if (v.trim()) submit(v.trim());
      return;
    }
    if (input.handleKey(e) && e.key.length === 1) sfx.tick();
  }

  const { phase } = s;
  const hearts = '♥'.repeat(s.lives) + '♡'.repeat(LIVES - s.lives);
  const stats = [
    { label: 'level', value: s.level, tone: 'accent' },
    { label: 'score', value: s.score },
    { label: 'lives', value: hearts, tone: s.lives <= 1 ? 'bad' : undefined },
    { label: 'streak', value: s.streak, tone: s.streak >= 5 ? 'good' : undefined },
    { label: 'best', value: best ?? '—' },
  ];
  const hints = [
    <><kbd>Enter</kbd> / <kbd>Space</kbd> submit</>,
    <><kbd>Backspace</kbd> delete</>,
    <><kbd>Ctrl</kbd>+<kbd>Backspace</kbd> clear</>,
    <><kbd>Enter</kbd> start / restart</>,
  ];

  return (
    <GameShell title="Ghost Keys" accent="#f59e0b" backHref={backHref} stats={stats} onKey={onKey} hints={hints}>
      <div className={`gh-play gh-${phase}`}>
        {phase !== 'ready' && phase !== 'over' && <Board s={s} value={input.value} />}
      </div>

      {phase === 'ready' && (
        <Overlay
          eyebrow="memory typing"
          title="Ghost Keys"
          bullets={[
            'A word flashes in the centre, then ghosts out.',
            'Typing unlocks the moment it vanishes. Type it from memory.',
            'Submit with Enter or Space. Wrong answers cost a life (3 lives).',
            'Every 3 words: longer words, shorter flashes, nastier twists.',
          ]}
          onAction={start}
        />
      )}
      {phase === 'over' && (
        <Overlay
          eyebrow={s.newBest ? 'new best!' : 'game over'}
          title={s.newBest ? 'A new record' : 'The ghosts got away'}
          stats={[
            { label: 'score', value: s.score, big: true },
            { label: 'remembered', value: s.correct },
            { label: 'level', value: s.level },
            { label: 'best', value: best ?? s.score },
          ]}
          action="Press Enter to play again"
          onAction={start}
        >
          {s.longest && <p className="gh-longest">longest word remembered <b>{s.longest}</b></p>}
        </Overlay>
      )}
    </GameShell>
  );
}

function Board({ s, value }) {
  const { phase, prompt, round, ms, level, correct } = s;
  const size = sizeFor(prompt);
  return (
    <div className="gh-board">
      <div className="gh-top">
        <span className="gh-lvl">level {level}</span>
        <span className="gh-pips">
          {Array.from({ length: PER_LEVEL }, (_, i) => (
            <i key={i} className={i < correct % PER_LEVEL ? 'on' : ''} />
          ))}
        </span>
        <span className="gh-ms">{ms}ms</span>
      </div>

      <div className="gh-slot" style={{ '--gh-size': `${size}px` }}>
        {phase === 'wrong' ? (
          <Reveal target={prompt} typed={s.typed} />
        ) : (
          <>
            <div
              key={round}
              className={`gh-word ${phase === 'show' ? 'in' : 'out'}`}
              data-phase={phase === 'show' ? 'show' : 'gone'}
              aria-hidden={phase !== 'show'}
            >{phase === 'show' || phase === 'input' ? prompt : ''}</div>
            {phase !== 'show' && (
              <div className={`gh-typed ${phase === 'right' ? 'ok' : ''}`}>
                <span className="gh-text">{phase === 'right' ? prompt : value}</span>
                {phase === 'input' && <span className="gh-caret" />}
                {phase === 'input' && !value && <span className="gh-ph">type it</span>}
              </div>
            )}
          </>
        )}
        {phase === 'right' && (
          <div key={`g${round}`} className="gh-gain">+{s.gained}{s.levelUp && <em>level {level}</em>}</div>
        )}
      </div>

      <div className="gh-bar">
        {phase === 'show' && <i key={round} style={{ animationDuration: `${ms}ms` }} />}
      </div>
      <div className="gh-status">{STATUS[phase]}</div>
    </div>
  );
}

const STATUS = {
  show: 'memorise…',
  input: 'type it from memory',
  right: 'remembered',
  wrong: 'not quite',
};
