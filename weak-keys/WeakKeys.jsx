import { useMemo, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, sfx, tone } from '../kit/index.js';
import { useTypingSession, liveStats, TypingTape } from '../typing-core/index.js';
import Keyboard from './Keyboard.jsx';
import Results from './Results.jsx';
import FocusBadge from './FocusBadge.jsx';
import {
  DRILL_LEN, emptyKey, loadProfile, saveProfile, clearProfile, emptyProfile,
  mergeProfile, makeDrill, focusKeys, compareSession, isCalibrating,
} from './logic.js';
import './weak-keys.css';

const ACCENT = '#f472b6';
const emptySess = () => ({ keys: {}, bigrams: {} });

export default function WeakKeys({ backHref }) {
  const [phase, setPhase] = useState('start'); // start | play
  const [profile, setProfile] = useState(loadProfile);
  const [confirmReset, setConfirmReset] = useState(false);
  const [best, recordBest] = useBest('weak-keys');
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const pending = useRef(null);
  const sessionRef = useRef(null);
  const stageRef = useRef(null);

  const flash = () => {
    const el = stageRef.current;
    if (!el) return;
    el.classList.remove('wk-miss');
    void el.offsetWidth;
    el.classList.add('wk-miss');
  };

  // Save whatever this drill measured, even if it was cut short.
  const commit = (st) => {
    if (st.committed || !Object.keys(st.sess.keys).length) return null;
    st.committed = true;
    const prev = profileRef.current;
    const next = mergeProfile(prev, st.sess);
    saveProfile(next);
    profileRef.current = next;
    setProfile(next);
    return { prev, next };
  };

  const session = useTypingSession({
    // The first call builds the drill; refills (called with prev) add nothing: a drill is fixed-length.
    generate: (n, prev) => {
      if (prev !== undefined) return [];
      pending.current = makeDrill(profileRef.current);
      return pending.current.words;
    },
    initState: () => ({
      drill: pending.current, sess: emptySess(), lastKeyT: 0, prevOk: false,
      pulse: null, pulseId: 0, committed: false,
    }),
    onChar: (st, ok) => {
      const word = st.words[st.wi], j = st.input.length - 1, c = word[j];
      const now = performance.now();
      if (c) {
        const k = (st.sess.keys[c] ??= emptyKey());
        k.n++;
        if (!ok) {
          k.err++;
          if (j > 0) { const g = word[j - 1] + c; st.sess.bigrams[g] = (st.sess.bigrams[g] ?? 0) + 1; }
        } else if (st.prevOk && st.lastKeyT && now - st.lastKeyT < 1500) {
          k.lat += now - st.lastKeyT; k.latN++;
        }
        st.pulse = { c, ok, id: ++st.pulseId };
      }
      st.lastKeyT = now; st.prevOk = ok;
      if (ok) sfx.tick(); else { tone(170, 0.07, 'square', 0.03); flash(); }
      // Last word typed correctly: no need to press space.
      if (st.wi === DRILL_LEN - 1 && st.input === word) sessionRef.current?.finish('done');
    },
    onWord: (st, { ok }) => {
      st.lastKeyT = performance.now(); st.prevOk = ok;
      if (!ok) flash();
      if (st.wi >= DRILL_LEN) sessionRef.current?.finish('done');
    },
    onFinish: (st, reason, base) => {
      const saved = commit(st);
      const complete = reason === 'done';
      const wpm = Math.round(base.wpm);
      const isNew = complete && wpm > 0 && recordBest(wpm);
      if (isNew) sfx.win(); else sfx.ok();
      return {
        complete, isNew,
        compare: saved ? compareSession(saved.prev, st.sess) : { improved: [], worse: [] },
        nextFocus: focusKeys(saved?.next ?? profileRef.current),
        words: complete ? DRILL_LEN : st.history.length,
      };
    },
  });
  sessionRef.current = session;
  const { st } = session;

  const begin = () => { setConfirmReset(false); session.restart(); setPhase('play'); };

  const resetStats = () => {
    if (!confirmReset) { setConfirmReset(true); sfx.step(); return; }
    clearProfile();
    const p = emptyProfile();
    profileRef.current = p;
    setProfile(p);
    setConfirmReset(false);
    session.restart(); // regenerate the drill from the clean profile
    sfx.bad();
  };

  const onKey = (e) => {
    const s = session.ref.current;
    if (phase === 'start') {
      if (e.key === 'Enter') { e.preventDefault(); begin(); }
      else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); resetStats(); }
      else if (confirmReset) setConfirmReset(false);
      return;
    }
    if (s.status === 'done') {
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); begin(); }
      else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); setPhase('start'); }
      return;
    }
    if (e.key === 'Tab' || e.key === 'Escape') commit(s); // keep partial data on restart
    if (e.key === 'Backspace') s.prevOk = false;           // don't time corrections
    session.onKey(e);
  };

  // live heatmap: stored profile + this drill so far (recomputed per keystroke only)
  const keystrokes = st.correctKeys + st.wrongKeys;
  const live = useMemo(
    () => (st.committed || !keystrokes ? profile : mergeProfile(profile, st.sess, 1)),
    [profile, st, keystrokes], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const ls = liveStats(st);
  const drill = st.drill ?? { focus: [], calibrating: true };
  const done = phase === 'play' && st.status === 'done' && st.results;
  const wordsDone = st.results?.complete ? DRILL_LEN : Math.min(DRILL_LEN, st.wi);

  const stats = [
    { label: 'wpm', value: Math.round(ls.wpm), tone: 'accent' },
    { label: 'acc', value: `${Math.round(ls.acc)}%`, tone: ls.acc < 90 && keystrokes ? 'bad' : undefined },
    { label: 'words', value: `${wordsDone}/${DRILL_LEN}` },
    { label: 'focus', value: drill.calibrating ? 'calibrate' : drill.focus.join(' ') },
    { label: 'best', value: best ?? '-' },
  ];

  const hints = phase === 'start'
    ? [<><kbd>enter</kbd> start drill</>, <><kbd>r</kbd> reset my stats</>]
    : st.status === 'done'
      ? [<><kbd>enter</kbd> next drill</>, <><kbd>r</kbd> menu / reset stats</>]
      : [
      <><kbd>a-z</kbd> type</>,
      <><kbd>space</kbd> next word</>,
      <><kbd>tab</kbd> new drill</>,
      <><kbd>shift</kbd>+<kbd>enter</kbd> stop</>,
      ];

  const nextFocus = focusKeys(profile);
  const calibrating = isCalibrating(profile);

  return (
    <GameShell title="Weak Keys" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="wk-root">
      <div className="wk-stage" ref={stageRef} onAnimationEnd={(e) => e.target === e.currentTarget && e.currentTarget.classList.remove('wk-miss')}>
        <div className="wk-top">
          <FocusBadge focus={drill.focus} calibrating={drill.calibrating} bigrams={drill.bigrams} />
          <div className="wk-progress" aria-label={`${wordsDone} of ${DRILL_LEN} words`}>
            <i style={{ transform: `scaleX(${wordsDone / DRILL_LEN})` }} />
          </div>
        </div>
        <TypingTape st={st} className="wk-tape" />
        <div className="wk-under">
          {st.status === 'idle' ? 'start typing when ready, the clock starts on your first key' : `${DRILL_LEN - wordsDone} words to go`}
        </div>
        <Keyboard profile={live} focus={drill.focus} pulse={st.pulse} />
      </div>

      {phase === 'start' && (
        <Overlay
          eyebrow="adaptive typing drill"
          title="Weak Keys"
          bullets={[
            `Type a drill of ${DRILL_LEN} real words. Space moves to the next word.`,
            'Every keystroke is measured: misses and time since the previous key, per letter.',
            'Each new drill over-represents your weakest keys and the letter pairs you fumble.',
            'The heatmap goes green to red as you type. Stats are kept across sessions.',
          ]}
          action="Press Enter to start"
          onAction={begin}
        >
          <div className="wk-start-info">
            {calibrating
              ? <span>No profile yet: the first drill <b>calibrates</b> every key.</span>
              : <span>Next focus: {nextFocus.map((c) => <kbd key={c}>{c}</kbd>)} · {profile.sessions} drill{profile.sessions === 1 ? '' : 's'} recorded</span>}
          </div>
          <button
            className={`wk-reset ${confirmReset ? 'armed' : ''}`}
            onClick={(e) => { e.currentTarget.blur(); resetStats(); }}
          >
            {confirmReset ? <>Press <kbd>R</kbd> again to wipe all key stats</> : <>Reset my stats <kbd>R</kbd></>}
          </button>
        </Overlay>
      )}

      {done && <Results r={st.results} best={best} profile={profile} onAction={begin} />}
    </GameShell>
  );
}
