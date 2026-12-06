import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../kit/index.js';
import { SUIT_GLYPH, fmtTime } from './cards.js';
import { addConfusion } from './confusions.js';
import { PlayingCard, SuitMark } from './Card.jsx';
import { PendingChip } from './Palette.jsx';
import useCardInput from './useCardInput.js';
import useTimers from './useTimers.js';
import { TYPES, ROUND_LEN, MISS_PENALTY, makeQuiz } from './learn.js';

/** Flashcard quiz on the deck's structure: 20 quick questions, scored by time (+3s per miss). */
export default function LearnMode({ api, onStats, onEnd, best, recordBest }) {
  const [s, setS] = useState(() => ({ quiz: makeQuiz(), i: 0, fb: null, right: 0, streak: 0, bestStreak: 0, startAt: 0 }));
  const ref = useRef(s);
  const { later, clear } = useTimers();
  const update = useCallback((patch) => { ref.current = { ...ref.current, ...patch }; setS(ref.current); }, []);

  const finish = useCallback((complete = false) => {
    clear();
    const st = ref.current;
    const asked = st.i + (st.fb ? 1 : 0);
    const misses = asked - st.right;
    const score = complete ? Math.round(performance.now() - st.startAt + misses * MISS_PENALTY) : null;
    const newBest = complete && recordBest(score);
    onEnd({
      eyebrow: newBest ? 'new best!' : complete ? 'round complete' : 'session ended',
      title: newBest ? 'Fastest round yet' : 'Learn the deck',
      stats: [
        { label: complete ? 'score (time + 3s/miss)' : 'answered', value: complete ? fmtTime(score) : `${asked}/${ROUND_LEN}`, big: true },
        { label: 'correct', value: `${st.right}/${asked}` },
        { label: 'best streak', value: st.bestStreak },
      ],
    });
  }, [clear, onEnd, recordBest]);

  const answer = useCallback((value, entered) => {
    const st = ref.current;
    if (st.fb) return;
    const q = st.quiz[st.i];
    const want = TYPES[q.type].answer(q.id);
    const ok = value === want;
    const streak = ok ? st.streak + 1 : 0;
    if (ok) sfx.ok(); else { sfx.bad(); if (entered) addConfusion(entered, q.id); }
    update({ fb: { ok, value }, right: st.right + (ok ? 1 : 0), streak, bestStreak: Math.max(st.bestStreak, streak), startAt: st.startAt || performance.now() });
    later(() => {
      if (ref.current.i + 1 >= ROUND_LEN) { finish(true); return; }
      update({ i: ref.current.i + 1, fb: null });
    }, ok ? 520 : 1500);
  }, [finish, later, update]);

  const input = useCardInput((id) => answer(id, id));

  // The clock starts when the first question appears.
  useEffect(() => { update({ startAt: performance.now() }); }, [update]);

  const onKey = (e) => {
    const st = ref.current;
    if (st.fb || e.ctrlKey || e.metaKey || e.altKey) return;
    const type = TYPES[st.quiz[st.i].type];
    if (type.card) { input.handleKey(e); return; }
    if (e.key.length !== 1) return;
    const v = type.parse(e.key);
    if (v) { e.preventDefault(); answer(v); }
  };
  api.current = { onKey, finish: () => finish(false) };

  const { quiz, i, fb, right, streak } = s;
  const asked = i + (fb ? 1 : 0);
  useEffect(() => {
    onStats({ round: `${Math.min(i + 1, ROUND_LEN)}/${ROUND_LEN}`, accuracy: asked ? Math.round((right / asked) * 100) : null, extra: [{ label: 'streak', value: streak, tone: streak >= 5 ? 'good' : '' }] });
  }, [onStats, i, asked, right, streak]);

  const q = quiz[i];
  const type = TYPES[q.type];
  const want = type.answer(q.id);
  return (
    <div className="dm-mode dm-learn" data-type={q.type} data-card={q.id} data-answer={want} data-fb={fb ? (fb.ok ? 'ok' : 'bad') : ''}>
      <div className="dm-learn-progress">
        {quiz.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}
      </div>
      <div className="dm-head">
        <div className="dm-head-title" key={i}>{type.prompt}</div>
      </div>
      <div className={`dm-learn-card ${fb ? (fb.ok ? 'good' : 'bad') : ''}`} key={`c${i}`}>
        {type.glyphOnly ? (
          <div className="dm-learn-glyph"><svg viewBox="0 0 100 100"><SuitMark suit={q.id[1]} x={50} y={50} size={88} /></svg></div>
        ) : (
          <PlayingCard id={q.id} w={170} />
        )}
      </div>
      <div className="dm-learn-answer">
        {fb ? (
          <div className={`dm-learn-fact ${fb.ok ? 'good' : 'bad'}`}>
            {fb.ok ? '✓ ' : '✗ '}{type.fact(q.id)}
          </div>
        ) : type.card ? (
          <PendingChip pending={input.pending} idleText="rank then suit, e.g. Q then D" />
        ) : (
          <div className="dm-chips">
            {type.chips.map((c) => (
              <span key={c.key} className="dm-chip"><kbd>{c.key}</kbd> {c.label}</span>
            ))}
          </div>
        )}
      </div>
      <div className="dm-learn-legend">
        {['S', 'H', 'D', 'C'].map((su) => <span key={su}>{SUIT_GLYPH[su]} <kbd>{su}</kbd></span>)}
      </div>
    </div>
  );
}
