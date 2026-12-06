import { useRef, useState } from 'react';
import { GameShell, Overlay, useBest, sfx, tone } from '../kit/index.js';
import { useTypingSession, liveStats } from '../typing-core/index.js';
import Tape from './Tape.jsx';
import ModeHud from './ModeHud.jsx';
import Results from './Results.jsx';
import DurationPicker, { DURATIONS } from './DurationPicker.jsx';
import { MODES, emptyModeStats, modeOf } from './modes.js';
import './mirror-type.css';

const ACCENT = '#60a5fa';
const DUR_KEY = 'mirror-type_duration';

function loadDuration() {
  const v = Number(localStorage.getItem(DUR_KEY));
  return v === 60 ? 60 : 30;
}

export default function MirrorType({ backHref }) {
  const [phase, setPhase] = useState('start'); // start | play
  const [duration, setDurationState] = useState(loadDuration);
  const durRef = useRef(duration);
  const [best30, record30] = useBest('mirror-type-30');
  const [best60, record60] = useBest('mirror-type-60');
  const stageRef = useRef(null);
  const sessionRef = useRef(null);

  const setDuration = (d) => {
    durRef.current = d;
    localStorage.setItem(DUR_KEY, String(d));
    setDurationState(d);
    sfx.step();
  };

  const flash = (cls) => {
    const el = stageRef.current;
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth; // restart the CSS animation
    el.classList.add(cls);
  };

  const session = useTypingSession({
    list: 'english',
    initState: () => ({ seed: (Math.random() * 2 ** 32) >>> 0, modeStats: emptyModeStats(), duration: durRef.current }),
    onChar: (st, ok) => {
      const ms = st.modeStats[modeOf(st.wi)];
      if (ok) { ms.ok++; sfx.tick(); } else { ms.bad++; tone(170, 0.07, 'square', 0.03); flash('mt-miss'); }
    },
    onWord: (st, { index, ok }) => {
      const ms = st.modeStats[modeOf(index)];
      ms.words++;
      if (ok) { ms.ok++; ms.wordsOk++; } else { ms.bad++; flash('mt-miss'); }
      if (modeOf(st.wi) !== modeOf(index)) tone(300, 0.35, 'sine', 0.05, 900); // mode switch whoosh
    },
    onTick: (st, { secs }) => {
      if (st.status === 'running' && secs >= st.duration) sessionRef.current?.finish('time');
    },
    onFinish: (st, reason, base) => {
      const wpm = Math.round(base.wpm);
      let isNew = false;
      if (reason === 'time') {
        isNew = (st.duration === 60 ? record60 : record30)(wpm);
        if (isNew) sfx.win(); else sfx.ok();
      }
      return { modes: structuredClone(st.modeStats), duration: st.duration, isNew };
    },
  });
  sessionRef.current = session;
  const { st } = session;

  const begin = () => { session.restart(); setPhase('play'); };

  const onKey = (e) => {
    const s = session.ref.current;
    const atMenu = phase === 'start' || s.status === 'done';
    if (atMenu) {
      if (DURATIONS[e.key]) { e.preventDefault(); setDuration(DURATIONS[e.key]); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); begin(); }
      return;
    }
    // Before the first key the length can still change; restart so the new length applies.
    if (s.status === 'idle' && DURATIONS[e.key]) {
      e.preventDefault(); setDuration(DURATIONS[e.key]); session.restart(); return;
    }
    session.onKey(e);
  };

  const live = liveStats(st);
  const dur = st.status === 'idle' ? duration : st.duration;
  const left = Math.max(0, Math.ceil(dur - live.secs));
  const mode = MODES[modeOf(st.wi)];
  const best = duration === 60 ? best60 : best30;
  const done = phase === 'play' && st.status === 'done' && st.results;

  const stats = [
    { label: 'wpm', value: Math.round(live.wpm), tone: 'accent' },
    { label: 'acc', value: `${Math.round(live.acc)}%`, tone: live.acc < 90 ? 'bad' : undefined },
    { label: 'time', value: `${left}s`, tone: left <= 5 && st.status === 'running' ? 'bad' : undefined },
    { label: 'mode', value: phase === 'play' && !done ? mode.label.toLowerCase() : '-' },
    { label: `best ${duration}s`, value: best ?? '-' },
  ];

  const hints = [
    <><kbd>a-z</kbd> type the real word</>,
    <><kbd>space</kbd> next word</>,
    <><kbd>tab</kbd> restart</>,
    <><kbd>1</kbd>/<kbd>2</kbd> 30s / 60s</>,
    <><kbd>shift</kbd>+<kbd>enter</kbd> stop</>,
  ];

  return (
    <GameShell title="Mirror Type" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="mt-root">
      <div className="mt-stage" ref={stageRef} onAnimationEnd={(e) => e.currentTarget.classList.remove('mt-miss')}>
        <div className="mt-timebar">
          <i style={{ transform: `scaleX(${st.status === 'idle' ? 1 : Math.max(0, 1 - live.secs / dur)})` }} />
        </div>
        <ModeHud st={st} />
        <Tape st={st} />
        <div className="mt-under">
          {st.status === 'idle' ? 'start typing to begin the clock' : 'type the real word, not what you see'}
        </div>
      </div>

      {phase === 'start' && (
        <Overlay
          eyebrow="typing test, distorted"
          title="Mirror Type"
          bullets={[
            'Type the real words, even though they show up mirrored, upside down, flipped or backwards.',
            'Every 8 words the text flips into a new mode. MIXED scrambles each word differently.',
            'Green letters are right, red are wrong. Space submits a word.',
            'Beat the clock: wpm and accuracy per mode at the end.',
          ]}
          action="Press Enter to start"
          onAction={begin}
        >
          <DurationPicker duration={duration} onPick={setDuration} />
        </Overlay>
      )}

      {done && (
        <Results r={st.results} best={st.results.duration === 60 ? best60 : best30} duration={duration} onPick={setDuration} onAction={begin} />
      )}
    </GameShell>
  );
}
