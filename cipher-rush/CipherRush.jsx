import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useRaf, useTextInput, shuffle, sfx, tone } from '../kit/index.js';
import {
  WORDS_PER_ROUND, LIVES, HINT_COST, timeFor, revealFor, makeKey, encrypt, pickRoundWords, pointsFor,
} from './cipher.js';
import { CipherWord, KeyPanel, WordDots } from './parts.jsx';
import './cipher-rush.css';

const ACCENT = '#c084fc';
const OK_MS = 1050;
const BAD_MS = 1900;
const ROUND_MS = 1700;
// Every word starts with at least this share of its distinct letters known.
const FAIR_FLOOR = 0.4;

const IDLE = { phase: 'idle', round: 0, score: 0, lives: LIVES, cracked: 0, hints: 0 };

/** Fresh key and words for a round, with the round's share of pairs revealed. */
function buildRound(round, base) {
  const words = pickRoundWords(round);
  const { key, inv } = makeKey();
  const inPlay = [...new Set(words.join(''))].map((p) => key[p]);
  const known = new Set(shuffle(inPlay).slice(0, Math.round(inPlay.length * revealFor(round))));
  return {
    ...base, round, words, idx: 0, key, inv, known,
    letters: inPlay.sort(), log: [], fresh: new Set(), result: null, lastPts: 0, phase: 'round',
  };
}

/** Make sure the current word is inferable: top up known pairs to the fairness floor. */
function withFloor(g) {
  const cipher = [...new Set(encrypt(g.words[g.idx], g.key))];
  const need = Math.ceil(cipher.length * FAIR_FLOOR);
  const unknown = shuffle(cipher.filter((c) => !g.known.has(c)));
  const have = cipher.length - unknown.length;
  if (have >= need) return { ...g, fresh: new Set() };
  const add = unknown.slice(0, need - have);
  return { ...g, known: new Set([...g.known, ...add]), fresh: new Set(add) };
}

export default function CipherRush({ backHref }) {
  const [game, setGame] = useState(IDLE);
  const [secs, setSecs] = useState(0);
  const secsRef = useRef(0);
  const [best, recordBest] = useBest('cipher-rush');
  const gRef = useRef(game);
  gRef.current = game;
  const timeRef = useRef(0);
  const limitRef = useRef(1);
  const barRef = useRef(null);
  const timers = useRef([]);

  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const plain = game.words?.[game.idx] ?? '';

  const judgeRef = useRef(null);
  const input = useTextInput({
    onSubmit: (v) => judgeRef.current(v),
    maxLength: plain.length || 8,
  });
  const clearInput = input.clear;

  const beginWord = useCallback((g) => {
    const next = { ...withFloor(g), phase: 'play', result: null };
    limitRef.current = timeFor(next.round);
    timeRef.current = limitRef.current;
    secsRef.current = limitRef.current;
    setSecs(limitRef.current);
    if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
    clearInput();
    if (next.fresh.size) sfx.light(4);
    setGame(next);
  }, [clearInput]);

  const startRound = useCallback((round, base) => {
    const g = buildRound(round, base);
    if (round === 1) { beginWord(g); return; }
    setGame(g);
    sfx.win();
    later(() => beginWord(gRef.current), ROUND_MS);
  }, [beginWord, later]);

  const start = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    startRound(1, { score: 0, lives: LIVES, cracked: 0, hints: 0, newBest: false });
  }, [startRound]);

  const advance = useCallback(() => {
    const g = gRef.current;
    if (g.lives <= 0) {
      const newBest = recordBest(g.score);
      setGame({ ...g, phase: 'over', newBest });
      sfx.lose();
    } else if (g.idx + 1 >= WORDS_PER_ROUND) {
      startRound(g.round + 1, g);
    } else {
      beginWord({ ...g, idx: g.idx + 1 });
    }
  }, [beginWord, recordBest, startRound]);

  /** answer === null means the timer ran out. */
  const judge = useCallback((answer) => {
    const g = gRef.current;
    if (g.phase !== 'play') return;
    const word = g.words[g.idx];
    const ok = answer === word;
    const known = new Set(g.known);
    const fresh = new Set();
    for (const ch of word) {
      const c = g.key[ch];
      if (!known.has(c)) { known.add(c); fresh.add(c); }
    }
    const pts = ok ? pointsFor(word, g.round, timeRef.current) : 0;
    setGame({
      ...g, phase: 'result', known, fresh, lastPts: pts, log: [...g.log, ok],
      result: ok ? 'ok' : answer === null ? 'timeout' : 'bad',
      score: g.score + pts,
      lives: ok ? g.lives : g.lives - 1,
      cracked: g.cracked + (ok ? 1 : 0),
    });
    if (ok) {
      sfx.ok();
      [...word].forEach((_, i) => setTimeout(() => tone(520 * Math.pow(2, i / 12), 0.08, 'sine', 0.035), 120 + i * 55));
    } else {
      sfx.bad();
    }
    later(advance, ok ? OK_MS : BAD_MS);
  }, [advance, later]);
  judgeRef.current = judge;

  const hint = useCallback(() => {
    const g = gRef.current;
    const hidden = [...new Set(encrypt(g.words[g.idx], g.key))].filter((c) => !g.known.has(c));
    if (!hidden.length) { sfx.step(); return; }
    const c = hidden[Math.floor(Math.random() * hidden.length)];
    setGame({
      ...g, known: new Set([...g.known, c]), fresh: new Set([c]),
      score: Math.max(0, g.score - HINT_COST), hints: g.hints + 1,
    });
    sfx.pop();
  }, []);

  useRaf((dt) => {
    timeRef.current = Math.max(0, timeRef.current - dt);
    const t = timeRef.current;
    const bar = barRef.current;
    if (bar) {
      bar.style.transform = `scaleX(${t / limitRef.current})`;
      bar.dataset.low = t < 4 ? '1' : '';
    }
    const s = Math.ceil(t);
    if (s !== secsRef.current) {
      secsRef.current = s;
      if (s > 0 && s <= 3) sfx.step();
      setSecs(s);
    }
    if (t <= 0) judge(null);
  }, game.phase === 'play');

  const onKey = useCallback((e) => {
    const g = gRef.current;
    if (g.phase === 'idle' || g.phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      return;
    }
    if (g.phase !== 'play') {
      if (e.key === 'Enter' || e.key === ' ' || e.key === '?') e.preventDefault();
      return;
    }
    if (e.key === '?') { e.preventDefault(); hint(); return; }
    if (input.handleKey(e) && e.key.length === 1 && e.key !== ' ') sfx.tick();
  }, [hint, input, start]);

  const playing = game.phase !== 'idle' && game.phase !== 'over';
  const stats = [
    { label: 'round', value: game.round || '–' },
    { label: 'score', value: game.score, tone: 'accent' },
    { label: 'lives', value: '♥'.repeat(Math.max(0, game.lives)) || '–', tone: game.lives <= 1 && playing ? 'bad' : undefined },
    { label: 'time', value: playing ? `${secs}s` : '–', tone: playing && secs <= 3 ? 'bad' : undefined },
    { label: 'best', value: best ?? '–' },
  ];
  const hints = [
    <><kbd>a–z</kbd> type the plain word</>,
    <><kbd>Enter</kbd> / <kbd>Space</kbd> submit</>,
    <><kbd>?</kbd> reveal a letter (−{HINT_COST})</>,
    <><kbd>Backspace</kbd> erase</>,
  ];

  return (
    <GameShell title="Cipher Rush" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="cr-root">
      {game.words && game.phase !== 'idle' && (
        <div
          className={`cr-board cr-ph-${game.phase}`}
          data-phase={game.phase}
          data-plain={import.meta.env.DEV ? plain : undefined}
        >
          <div className="cr-top">
            <WordDots round={game.round} idx={game.idx} log={game.log} />
            <div className="cr-timer"><div ref={barRef} className="cr-timer-fill" /></div>
          </div>

          <div className="cr-center">
            <CipherWord
              key={`${game.round}-${game.idx}`}
              plain={plain}
              keyMap={game.key}
              known={game.known}
              fresh={game.fresh}
              typed={input.value}
              result={game.result}
              active={game.phase === 'play'}
            />
            <Feedback game={game} plain={plain} />
          </div>

          <KeyPanel letters={game.letters} known={game.known} inv={game.inv} fresh={game.fresh} />

          {game.phase === 'round' && (
            <div className="cr-banner">
              <span>round {game.round}</span>
              <b>New key</b>
              <em>{Math.round(revealFor(game.round) * 100)}% of pairs revealed · {timeFor(game.round)}s per word</em>
            </div>
          )}
        </div>
      )}

      {game.phase === 'idle' && (
        <Overlay
          eyebrow="decode · type · repeat"
          title="Cipher Rush"
          text="Every letter has been swapped for another. Crack the code before the clock runs out."
          bullets={[
            'Type the real word behind the encrypted one, then Enter or Space.',
            'The key panel shows known pairs like Q→B. Glowing tiles are unknown: infer them from the word shape.',
            'Each cracked word adds its pairs to the key. New round, new key, fewer pairs given.',
            `Press ? to reveal a letter for −${HINT_COST}. Wrong or too slow costs a life (3 lives).`,
          ]}
          onAction={start}
        />
      )}

      {game.phase === 'over' && (
        <Overlay
          eyebrow={game.newBest ? 'new best!' : 'signal lost'}
          title="Game over"
          text={`Best ${best ?? game.score}${game.hints ? ` · ${game.hints} hint${game.hints > 1 ? 's' : ''} used` : ''}`}
          stats={[
            { label: 'score', value: game.score, big: true },
            { label: 'words cracked', value: game.cracked },
            { label: 'round reached', value: game.round },
          ]}
          action="Press Enter to play again"
          onAction={start}
        />
      )}
    </GameShell>
  );
}

function Feedback({ game, plain }) {
  if (game.phase === 'result') {
    if (game.result === 'ok') return <div className="cr-msg cr-msg-ok">cracked <b>+{game.lastPts}</b></div>;
    return (
      <div className="cr-msg cr-msg-bad">
        {game.result === 'timeout' ? 'time up' : 'wrong'} · it was <b>{plain.toUpperCase()}</b>
      </div>
    );
  }
  if (game.phase === 'play') return <div className="cr-msg cr-msg-idle">type the decoded word</div>;
  return <div className="cr-msg" />;
}
