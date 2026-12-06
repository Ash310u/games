import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useRaf, useTextInput, sfx } from '../kit/index.js';
import { makePuzzle, tierFor } from './generators.js';
import './next-in-line.css';

const LIVES = 3;
const TIER_NAME = { 1: 'easy', 2: 'medium', 3: 'hard' };
const RING = 2 * Math.PI * 26;

const levelFor = (solved) => 1 + Math.floor(solved / 3);
const timeFor = (level) => Math.max(10, 25 - (level - 1) * 1.5);
const fresh = () => ({ phase: 'idle', level: 1, score: 0, lives: LIVES, streak: 0, bestStreak: 0, solved: 0, puzzle: null, result: null, gained: 0, typed: '', newBest: false, round: 0 });

function isCorrect(value, answer) {
  if (/^-?\d+$/.test(answer)) return /^-?\d+$/.test(value) && Number(value) === Number(answer);
  return value.toUpperCase() === answer;
}

function Tile({ value, i, className = '' }) {
  const s = String(value);
  const size = s.length > 4 ? 'xl' : s.length > 3 ? 'lg' : '';
  return <div className={`nil-tile ${size} ${className}`} style={{ animationDelay: `${i * 90}ms` }}>{s.replace('-', '−')}</div>;
}

function TimerRing({ ringRef, secsRef }) {
  return (
    <div className="nil-timer">
      <svg viewBox="0 0 60 60">
        <circle className="nil-ring-bg" cx="30" cy="30" r="26" />
        <circle ref={ringRef} className="nil-ring" cx="30" cy="30" r="26" strokeDasharray={RING} />
      </svg>
      <span ref={secsRef} />
    </div>
  );
}

export default function NextInLine({ backHref }) {
  const [g, setG] = useState(fresh);
  const gRef = useRef(g);
  gRef.current = g;
  const [best, recordBest] = useBest('next-in-line');
  const clock = useRef({ start: 0, limit: 25, lastSec: -1 });
  const ringRef = useRef(null);
  const secsRef = useRef(null);
  const timerWrap = useRef(null);
  const advanceTimer = useRef(null);
  const advanceRef = useRef(null);

  const nextPuzzle = useCallback((state) => {
    const level = levelFor(state.solved);
    const puzzle = makePuzzle(tierFor(level), state.puzzle?.id);
    clock.current = { start: performance.now(), limit: timeFor(level), lastSec: -1 };
    return { ...state, phase: 'play', level, puzzle, result: null, typed: '', gained: 0, round: state.round + 1 };
  }, []);

  const finishRound = useCallback((result, typed) => {
    const s = gRef.current;
    if (s.phase !== 'play') return;
    const elapsed = (performance.now() - clock.current.start) / 1000;
    let next;
    if (result === 'ok') {
      const tier = s.puzzle.tier;
      const speed = Math.max(0, 1 - elapsed / clock.current.limit);
      const streak = s.streak + 1;
      const gained = tier * 100 + Math.round(tier * 100 * speed) + Math.min(streak - 1, 10) * 15;
      next = { ...s, phase: 'reveal', result, typed, gained, score: s.score + gained, streak, bestStreak: Math.max(s.bestStreak, streak), solved: s.solved + 1 };
      sfx.ok();
    } else {
      next = { ...s, phase: 'reveal', result, typed, gained: 0, streak: 0, lives: s.lives - 1 };
      sfx.bad();
    }
    setG(next);
    clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => advanceRef.current(), result === 'ok' ? 1700 : 3600);
  }, []);

  const input = useTextInput({
    onSubmit: (v) => finishRound(isCorrect(v, gRef.current.puzzle.answer) ? 'ok' : 'bad', v),
    allow: /^[0-9a-z-]$/i,
    submitKeys: ['Enter'],
    lowercase: false,
    maxLength: 6,
  });

  const advance = useCallback(() => {
    clearTimeout(advanceTimer.current);
    const s = gRef.current;
    if (s.phase !== 'reveal') return;
    input.clear();
    if (s.lives <= 0) {
      const newBest = recordBest(s.score);
      sfx.lose();
      setG({ ...s, phase: 'over', newBest });
    } else {
      setG(nextPuzzle(s));
    }
  }, [input, nextPuzzle, recordBest]);
  advanceRef.current = advance;

  const start = useCallback(() => {
    input.clear();
    sfx.pop();
    setG(nextPuzzle(fresh()));
  }, [input, nextPuzzle]);

  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  // per-frame timer: writes straight to the DOM, re-renders nothing
  useRaf((_, now) => {
    const c = clock.current;
    const left = Math.max(0, c.limit - (now - c.start) / 1000);
    const frac = left / c.limit;
    if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - frac));
    const sec = Math.ceil(left);
    if (sec !== c.lastSec) {
      c.lastSec = sec;
      if (secsRef.current) secsRef.current.textContent = sec;
      timerWrap.current?.classList.toggle('low', frac < 0.3);
      if (frac < 0.3 && sec > 0) sfx.step();
    }
    if (left <= 0) finishRound('timeout', '');
  }, g.phase === 'play');

  const onKey = (e) => {
    const { phase } = gRef.current;
    if (phase === 'idle' || phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      return;
    }
    if (phase === 'reveal') {
      if (e.key === 'Enter') { e.preventDefault(); advance(); }
      return;
    }
    const before = input.value;
    if (input.handleKey(e) && e.key.length === 1 && before.length < 6) sfx.tick();
  };

  const { phase, puzzle, result } = g;
  const shown = phase === 'reveal' ? (result === 'ok' ? g.typed : puzzle.answer) : input.value;

  const stats = [
    { label: 'level', value: g.level },
    { label: 'score', value: g.score, tone: 'accent' },
    { label: 'lives', value: '●'.repeat(Math.max(0, g.lives)) + '○'.repeat(LIVES - Math.max(0, g.lives)), tone: g.lives <= 1 && phase !== 'idle' ? 'bad' : undefined },
    { label: 'streak', value: g.streak, tone: g.streak >= 3 ? 'good' : undefined },
    { label: 'best', value: best ?? '—' },
  ];

  const hints = [
    <><kbd>0-9</kbd> <kbd>A-Z</kbd> <kbd>-</kbd> type the next term</>,
    <><kbd>Backspace</kbd> erase</>,
    <><kbd>Enter</kbd> submit / continue</>,
  ];

  return (
    <GameShell title="Next in Line" accent="#fb7185" backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="nil-root">
      {puzzle && phase !== 'idle' && (
        <div className={`nil-board ${phase} ${result ?? ''}`} data-answer={puzzle.answer} data-phase={phase} data-kind={puzzle.letters ? 'letters' : 'number'}>
          <div className="nil-top">
            <span className={`nil-tier t${puzzle.tier}`}>{TIER_NAME[puzzle.tier]}</span>
            <div ref={timerWrap} className="nil-timer-wrap"><TimerRing ringRef={ringRef} secsRef={secsRef} /></div>
            <span className="nil-kind">{puzzle.letters ? 'letters' : 'numbers'}</span>
          </div>

          <div className="nil-row" key={g.round}>
            {puzzle.terms.map((t, i) => <Tile key={i} value={t} i={i} />)}
            <Tile
              i={puzzle.terms.length}
              value={shown || '?'}
              className={`nil-q ${shown ? 'typed' : ''} ${phase === 'play' ? 'live' : ''} ${phase === 'reveal' ? `res-${result}` : ''}`}
            />
          </div>

          <div className="nil-caption" key={`c${g.round}${phase}`}>
            {phase === 'play' && <span className="nil-prompt">What comes next?</span>}
            {phase === 'reveal' && (
              <>
                <div className={`nil-verdict ${result}`}>
                  {result === 'ok' && <>Correct <b>+{g.gained}</b></>}
                  {result === 'bad' && <>Not quite: you typed <s>{g.typed.toUpperCase()}</s>, answer <b>{puzzle.answer}</b></>}
                  {result === 'timeout' && <>Time's up: answer <b>{puzzle.answer}</b></>}
                </div>
                <div className="nil-explain">{puzzle.explanation}</div>
              </>
            )}
          </div>
        </div>
      )}

      {phase === 'idle' && (
        <Overlay
          eyebrow="pattern puzzle"
          title="Next in Line"
          bullets={[
            'Spot the hidden rule behind each sequence.',
            'Type the next term (a number or a letter) and press Enter.',
            'Answer fast for more points; streaks add a bonus.',
            'Wrong answer or timeout costs a life. You have 3.',
          ]}
          onAction={start}
        />
      )}

      {phase === 'over' && (
        <Overlay
          eyebrow={g.newBest ? 'new best!' : 'game over'}
          title={g.newBest ? 'New personal best' : 'Out of lives'}
          stats={[
            { label: 'score', value: g.score, big: true },
            { label: 'solved', value: g.solved },
            { label: 'best streak', value: g.bestStreak },
            { label: 'best', value: best ?? g.score },
          ]}
          action="Press Enter to play again"
          onAction={start}
        />
      )}
    </GameShell>
  );
}
