import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, useTextInput, shuffle, sfx } from '../kit/index.js';
import { SESSION, pickSession } from './sentences.js';
import { compare } from './diff.js';
import { RATES, useSpeech } from './speech.js';
import { addMisheard, topMisheard } from './misheard.js';
import { DiffView, Pips, RateSwitch, Speaker, TierTag, TypedLine } from './parts.jsx';
import './listen-type.css';

const ACCENT = '#2dd4bf';
const RATE_KEY = 'listen-type_rate';
const MODE_KEY = 'listen-type_mode';
const FIRST_PLAY_MS = 450;
// Too common to be interesting in the misheard-word lists.
const FILLER = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'and', 'is', 'it', 'for', 'by']);

const IDLE = { phase: 'idle', items: [], idx: 0, results: [], replays: 0, totalReplays: 0 };

const readRate = () => {
  const raw = localStorage.getItem(RATE_KEY);
  const v = raw === null ? NaN : Number(raw);
  return Number.isInteger(v) && v >= 0 && v < RATES.length ? v : 1;
};
/** How long the sentence stays visible in flash mode. */
const flashMs = (text, rateIdx) => Math.round((900 + text.length * 55) * RATES[rateIdx].flash);
const average = (results) => (results.length ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / results.length) : 0);

export default function ListenType({ backHref }) {
  const [game, setGame] = useState(IDLE);
  const gRef = useRef(game);
  gRef.current = game;
  const [rateIdx, setRateIdx] = useState(readRate);
  const rateRef = useRef(rateIdx);
  rateRef.current = rateIdx;
  const [preferFlash, setPreferFlash] = useState(() => localStorage.getItem(MODE_KEY) === 'flash');
  const [flashing, setFlashing] = useState(false);
  const flashRef = useRef(false);
  const [best, recordBest] = useBest('listen-type');
  const speech = useSpeech();
  const mode = speech.ready && !preferFlash ? 'voice' : 'flash';
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const timers = useRef([]);
  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const clearTimers = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => { localStorage.setItem(RATE_KEY, String(rateIdx)); }, [rateIdx]);

  const submitRef = useRef(null);
  const input = useTextInput({
    onSubmit: (v) => submitRef.current(v),
    allow: /^[ -~’]$/,
    submitKeys: ['Enter'],
    maxLength: 220,
    lowercase: false,
  });
  const clearInput = input.clear;

  const endFlash = useCallback(() => { flashRef.current = false; setFlashing(false); }, []);

  /** Speak (or flash) the current sentence. */
  const play = useCallback(() => {
    const g = gRef.current;
    const text = g.items[g.idx]?.text;
    if (!text) return;
    if (modeRef.current === 'voice') {
      speech.speak(text, RATES[rateRef.current].rate);
      return;
    }
    clearTimers();
    flashRef.current = true;
    setFlashing(true);
    later(endFlash, flashMs(text, rateRef.current));
  }, [clearTimers, endFlash, later, speech]);

  const stopAll = useCallback(() => { clearTimers(); speech.stop(); endFlash(); }, [clearTimers, endFlash, speech]);

  const begin = useCallback((g) => {
    stopAll();
    clearInput();
    setGame(g);
    gRef.current = g;
    // Flash mode: hold the input until the sentence has been shown.
    if (modeRef.current === 'flash') { flashRef.current = true; setFlashing(true); }
    later(play, FIRST_PLAY_MS);
  }, [clearInput, later, play, stopAll]);

  const start = useCallback(() => {
    begin({ ...IDLE, phase: 'play', items: pickSession(shuffle), newBest: false, misheard: [] });
  }, [begin]);

  const replay = useCallback(() => {
    const g = gRef.current;
    if (g.phase === 'result' && modeRef.current === 'flash') return; // the diff already shows the sentence
    if (g.phase === 'play') setGame({ ...g, replays: g.replays + 1, totalReplays: g.totalReplays + 1 });
    sfx.step();
    play();
  }, [play]);

  const submit = useCallback((typed) => {
    const g = gRef.current;
    if (g.phase !== 'play' || flashRef.current) return;
    stopAll();
    const item = g.items[g.idx];
    const res = compare(item.text, typed);
    const wrong = res.ops.filter((o) => (o.type === 'sub' || o.type === 'miss') && !FILLER.has(o.key)).map((o) => o.key);
    addMisheard(wrong);
    setGame({
      ...g, phase: 'result',
      results: [...g.results, { ...res, typed, replays: g.replays }],
      misheard: [...g.misheard, ...wrong],
    });
    if (res.accuracy >= 90) sfx.ok(); else if (res.accuracy >= 60) sfx.pop(); else sfx.bad();
  }, [stopAll]);
  submitRef.current = submit;

  const next = useCallback(() => {
    const g = gRef.current;
    if (g.idx + 1 >= SESSION) {
      stopAll();
      const avg = average(g.results);
      const newBest = recordBest(avg);
      setGame({ ...g, phase: 'over', newBest, top: topMisheard(5) });
      if (newBest) sfx.win(); else sfx.ok();
      return;
    }
    begin({ ...g, phase: 'play', idx: g.idx + 1, replays: 0 });
  }, [begin, recordBest, stopAll]);

  const changeRate = useCallback((delta) => {
    const r = Math.max(0, Math.min(RATES.length - 1, rateRef.current + delta));
    if (r === rateRef.current) return;
    rateRef.current = r;
    setRateIdx(r);
    sfx.tick();
  }, []);

  const setFlash = useCallback((flash) => {
    localStorage.setItem(MODE_KEY, flash ? 'flash' : 'voice');
    setPreferFlash(flash);
    sfx.tick();
  }, []);
  const pickRate = useCallback((i) => changeRate(i - rateRef.current), [changeRate]);

  const onKey = useCallback((e) => {
    const g = gRef.current;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); changeRate(1); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); changeRate(-1); return; }

    if (g.phase === 'idle' || g.phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(); return; }
      if (['1', '2', '3'].includes(e.key)) { e.preventDefault(); changeRate(Number(e.key) - 1 - rateRef.current); return; }
      if ((e.key === 'm' || e.key === 'M') && speech.ready) {
        e.preventDefault();
        setFlash(!preferFlash);
      }
      return;
    }

    const isReplay = (e.key === 'Enter' && e.shiftKey) || e.key === 'Tab';
    if (isReplay) { e.preventDefault(); replay(); return; }

    if (g.phase === 'result') {
      if (e.key === 'Enter') { e.preventDefault(); next(); }
      return;
    }
    if (flashRef.current) {
      // The sentence is on screen: no typing until it is gone.
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') e.preventDefault();
      return;
    }
    if (input.handleKey(e) && e.key.length === 1 && e.key !== ' ') sfx.tick();
  }, [changeRate, input, next, preferFlash, replay, setFlash, speech.ready, start]);

  const { phase, items, idx, results } = game;
  const item = items[idx];
  const playing = phase === 'play' || phase === 'result';
  const avg = average(results);
  const last = phase === 'result' ? results[results.length - 1] : null;
  const active = mode === 'voice' ? speech.speaking : flashing;

  const stats = [
    { label: 'sentence', value: playing ? `${idx + 1}/${SESSION}` : '–' },
    { label: 'accuracy', value: results.length ? `${avg}%` : '–', tone: results.length ? (avg >= 90 ? 'good' : avg < 60 ? 'bad' : 'accent') : undefined },
    { label: 'replays', value: playing ? game.totalReplays : '–' },
    { label: 'speed', value: RATES[rateIdx].label },
    { label: 'best', value: best === null ? '–' : `${best}%` },
  ];
  const hints = phase === 'idle' || phase === 'over'
    ? [<><kbd>Enter</kbd> start</>, <><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> speed</>, ...(speech.ready ? [<><kbd>M</kbd> voice / flash</>] : [])]
    : phase === 'result'
    ? [<><kbd>Enter</kbd> next sentence</>, <><kbd>Shift</kbd>+<kbd>Enter</kbd> / <kbd>Tab</kbd> hear it again</>, <><kbd>↑</kbd><kbd>↓</kbd> speed</>]
    : [
      <><kbd>Enter</kbd> submit</>,
      <><kbd>Shift</kbd>+<kbd>Enter</kbd> / <kbd>Tab</kbd> replay</>,
      <><kbd>↑</kbd><kbd>↓</kbd> speed</>,
      <><kbd>Ctrl</kbd>+<kbd>⌫</kbd> clear</>,
    ];

  return (
    <GameShell title="Listen & Type" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="lt-root">
      {playing && item && (
        <div
          className={`lt-board lt-ph-${phase}`}
          data-phase={phase}
          data-mode={mode}
          data-sentence={import.meta.env.DEV ? item.text : undefined}
        >
          <div className="lt-top">
            <Pips idx={idx} results={results} />
            <div className="lt-top-right">
              <TierTag tier={item.tier} />
              <span className="lt-replays">{game.replays ? `${game.replays} replay${game.replays > 1 ? 's' : ''}` : 'no replays'}</span>
            </div>
          </div>

          <div className="lt-center">
            {phase === 'play' && (
              <>
                {mode === 'flash' && flashing ? (
                  <div className="lt-flash" key={`f-${idx}-${game.replays}`} style={{ '--ms': `${flashMs(item.text, rateIdx)}ms` }}>
                    <p>{item.text}</p>
                    <div className="lt-flash-bar" />
                  </div>
                ) : (
                  <Speaker on={active} mode={mode} />
                )}
                <div className="lt-status">
                  {active ? (mode === 'voice' ? 'listening…' : 'memorise it') : (
                    <>{mode === 'voice' ? 'replay' : 'show again'} with <kbd>Shift</kbd>+<kbd>Enter</kbd></>
                  )}
                </div>
                <TypedLine value={input.value} blocked={mode === 'flash' && flashing} />
              </>
            )}
            {phase === 'result' && last && <Result result={last} idx={idx} />}
          </div>
        </div>
      )}

      {phase === 'idle' && (
        <Overlay
          eyebrow="dictation practice"
          title="Listen & Type"
          text="A sentence is read aloud. Type exactly what you heard."
          bullets={[
            'Ten sentences per session, from short ones to long ones with numbers and names.',
            'Enter submits. Shift+Enter or Tab plays it again (replays are counted).',
            'You get a word-by-word diff and an accuracy score. Digits or words both count for numbers.',
            'No lives, no timer: just practice.',
          ]}
          onAction={start}
        >
          <Settings speech={speech} mode={mode} rateIdx={rateIdx} onRate={pickRate} onFlash={setFlash} />
        </Overlay>
      )}

      {phase === 'over' && (
        <Overlay
          eyebrow={game.newBest ? 'new best!' : 'session complete'}
          title="Session summary"
          text={`Best average ${best ?? avg}%`}
          stats={[
            { label: 'avg accuracy', value: `${avg}%`, big: true },
            { label: 'perfect', value: results.filter((r) => r.accuracy === 100).length },
            { label: 'replays', value: game.totalReplays },
          ]}
          action="Press Enter to play again"
          onAction={start}
        >
          <Misheard session={game.misheard} top={game.top} />
        </Overlay>
      )}
    </GameShell>
  );
}

function Result({ result, idx }) {
  const tone = result.accuracy >= 90 ? 'good' : result.accuracy >= 60 ? 'mid' : 'bad';
  const word = result.accuracy === 100 ? 'perfect' : result.accuracy >= 90 ? 'nearly' : result.accuracy >= 60 ? 'close' : 'keep at it';
  return (
    <div className="lt-result">
      <div className={`lt-acc lt-acc-${tone}`}>
        <b>{result.accuracy}%</b>
        <span>{word} · {result.ok}/{result.total} words{result.replays ? ` · ${result.replays} replay${result.replays > 1 ? 's' : ''}` : ''}</span>
      </div>
      <DiffView ops={result.ops} />
      <div className="lt-legend">
        <span className="ok">correct</span><span className="sub">wrong → expected</span><span className="miss">missing</span><span className="extra">extra</span>
      </div>
      <div className="lt-next"><kbd>Enter</kbd> {idx + 1 >= SESSION ? 'see summary' : 'next sentence'}</div>
    </div>
  );
}

function Settings({ speech, mode, rateIdx, onRate, onFlash }) {
  return (
    <div className="lt-settings">
      <div className="lt-set-row">
        <span>speed</span>
        <RateSwitch rates={RATES} value={rateIdx} onPick={onRate} />
        <small><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd></small>
      </div>
      <div className="lt-set-row">
        <span>mode</span>
        <div className="lt-rate">
          <span role="button" className={mode === 'voice' ? 'on' : speech.ready ? '' : 'off'} onClick={() => speech.ready && onFlash(false)}>voice</span>
          <span role="button" className={mode === 'flash' ? 'on' : ''} onClick={() => speech.ready && onFlash(true)}>flash</span>
        </div>
        <small>{speech.ready ? <kbd>M</kbd> : null}</small>
      </div>
      {speech.ready ? (
        <p className="lt-voice">voice: {speech.voiceName}</p>
      ) : (
        <p className="lt-notice">
          {speech.available ? 'No English speech voice found in this browser' : 'This browser has no speech synthesis'}
          , so you are in flash mode: each sentence appears briefly, then you type it from memory.
        </p>
      )}
    </div>
  );
}

function Misheard({ session, top }) {
  const counts = {};
  for (const w of session) counts[w] = (counts[w] || 0) + 1;
  const words = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 8);
  return (
    <div className="lt-mis">
      <div className="lt-mis-col">
        <h4>missed this session</h4>
        {words.length ? <div className="lt-mis-words">{words.map((w) => <span key={w}>{w}</span>)}</div> : <p>nothing. clean session!</p>}
      </div>
      {top?.length > 0 && (
        <div className="lt-mis-col">
          <h4>most often misheard</h4>
          <ol>{top.map(([w, n]) => <li key={w}><span>{w}</span><b>×{n}</b></li>)}</ol>
        </div>
      )}
    </div>
  );
}
