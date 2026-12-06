import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx, shuffle } from '../kit/index.js';
import { DECK, cardLabel } from './cards.js';
import { addConfusion } from './confusions.js';
import { PlayingCard } from './Card.jsx';
import Palette, { PendingChip } from './Palette.jsx';
import useCardInput from './useCardInput.js';
import useTimers from './useTimers.js';

export const START_LEN = 5;
const MAX_SLIPS = 3;
const dealMs = (n) => Math.max(70, Math.min(320, 2600 / n));
const studyMs = (n) => 5000 + n * 2200;

/** Grid geometry for n cards; recall leaves room for the palette. */
function layout(n, recall) {
  const cols = n <= 8 ? n : n <= 20 ? Math.ceil(n / 2) : n <= 36 ? Math.ceil(n / 3) : 13;
  const rows = Math.ceil(n / cols);
  const gap = n > 20 ? 8 : 12;
  const rowGap = recall ? gap + 12 : gap; // room for the slot numbers
  const maxH = recall ? 290 : 440;
  const w = Math.floor(Math.min(124, (1040 - gap * (cols - 1)) / cols, ((maxH - rowGap * (rows - 1)) / rows) * (5 / 7)));
  return { cols, gap: `${rowGap}px ${gap}px`, w };
}

const INITIAL = {
  phase: 'deal', // deal | study | recall | review
  round: 1, len: START_LEN, cards: [], dealt: 0, entries: [], pos: 0,
  slips: 0, right: 0, total: 0, longest: 0, newBest: false,
};

/** Main mode: memorise N cards in order, then type them back. Perfect round → N+1. */
export default function SequenceMode({ api, onStats, onEnd, best, recordBest }) {
  const [s, setS] = useState(INITIAL);
  const ref = useRef(INITIAL);
  const { later, clear } = useTimers();
  const update = useCallback((patch) => { ref.current = { ...ref.current, ...patch }; setS(ref.current); }, []);

  const startRecall = useCallback(() => {
    clear();
    update({ phase: 'recall', dealt: ref.current.len });
    sfx.step();
  }, [clear, update]);

  const beginRound = useCallback((round, len) => {
    clear();
    const cards = shuffle(DECK).slice(0, len);
    update({ phase: 'deal', round, len, cards, dealt: 0, entries: Array(len).fill(null), pos: 0 });
    const step = dealMs(len);
    for (let i = 1; i <= len; i++) {
      later(() => { update({ dealt: i }); if (i % 2 || len < 20) sfx.pop(); }, 250 + i * step);
    }
    const dealEnd = 250 + len * step + 350;
    later(() => update({ phase: 'study', studyAt: performance.now() }), dealEnd);
    later(startRecall, dealEnd + studyMs(len));
  }, [clear, later, update, startRecall]);

  useEffect(() => { beginRound(1, START_LEN); }, [beginRound]);

  const finish = useCallback(() => {
    clear();
    const st = ref.current;
    onEnd({
      eyebrow: st.newBest ? 'new best!' : 'session complete',
      title: st.newBest ? `New best: ${st.longest} cards` : 'Sequence recall',
      stats: [
        { label: 'longest perfect', value: st.longest || '–', big: true },
        { label: 'rounds', value: st.round - (st.phase === 'review' ? 0 : 1) },
        { label: 'accuracy', value: st.total ? `${Math.round((st.right / st.total) * 100)}%` : '–' },
      ],
    });
  }, [clear, onEnd]);

  const enter = useCallback((id) => {
    const st = ref.current;
    if (st.phase !== 'recall') return;
    const want = st.cards[st.pos];
    const ok = id === want;
    if (ok) sfx.light(st.pos); else { sfx.bad(); if (id) addConfusion(id, want); }
    const entries = st.entries.slice();
    entries[st.pos] = id ?? '';
    const pos = st.pos + 1;
    const right = st.right + (ok ? 1 : 0);
    update({ entries, pos, right, total: st.total + 1 });
    if (pos < st.len) return;

    // Round over.
    const perfect = entries.every((e, i) => e === st.cards[i]);
    let { longest, newBest, slips } = ref.current;
    if (perfect) {
      longest = Math.max(longest, st.len);
      if (recordBest(st.len)) newBest = true;
      later(() => sfx.win(), 250);
    } else {
      slips += 1;
    }
    update({ phase: 'review', perfect, longest, newBest, slips });
  }, [later, recordBest, update]);

  const input = useCardInput(enter);

  const next = useCallback(() => {
    const st = ref.current;
    if (st.slips >= MAX_SLIPS) { finish(); return; }
    beginRound(st.round + 1, st.perfect ? Math.min(52, st.len + 1) : st.len);
  }, [beginRound, finish]);

  const onKey = (e) => {
    const { phase } = ref.current;
    if (phase === 'study' && e.key === ' ') { e.preventDefault(); startRecall(); return; }
    if (phase === 'recall') {
      if (input.handleKey(e)) return;
      if (e.key === ' ') { e.preventDefault(); input.reset(); enter(null); } // pass: reveal this card
      return;
    }
    if (phase === 'review' && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) next(); }
  };
  api.current = { onKey, finish };

  const { phase, round, len, cards, dealt, entries, pos, slips, right, total } = s;
  useEffect(() => {
    onStats({ round, accuracy: total ? Math.round((right / total) * 100) : null, extra: [{ label: 'cards', value: len }, { label: 'slips', value: `${slips}/${MAX_SLIPS}`, tone: slips ? 'bad' : '' }] });
  }, [onStats, round, right, total, len, slips]);

  const recall = phase === 'recall' || phase === 'review';
  const { cols, gap, w } = useMemo(() => layout(len, recall), [len, recall]);
  const used = useMemo(() => new Set(entries.filter(Boolean)), [entries]);

  return (
    <div className="dm-mode dm-seq" data-phase={phase} data-pos={pos} data-len={len}>
      <SeqHeader s={s} best={best} onRecall={startRecall} onNext={next} />
      <div className="dm-seq-grid" style={{ gridTemplateColumns: `repeat(${cols}, ${w}px)`, gap }}>
        {cards.map((id, i) => {
          if (i >= dealt) return <div key={i} className="dm-slot-empty" style={{ width: w, height: (w * 7) / 5 }} />;
          const entry = entries[i];
          const done = entry !== null;
          const wrong = done && entry !== id;
          const cls = [
            'dm-seq-card',
            phase === 'recall' && i === pos ? 'is-current' : '',
            done ? (wrong ? 'is-wrong' : 'is-right') : '',
          ].join(' ');
          return (
            <PlayingCard key={`${round}-${i}`} id={id} w={w} down={recall && !done} className={cls} data-card={id} data-i={i}>
              {recall && <span className="dm-seq-idx">{i + 1}</span>}
              {wrong && <span className="dm-seq-you">{entry ? `${w < 72 ? '' : 'you: '}${cardLabel(entry)}` : 'pass'}</span>}
            </PlayingCard>
          );
        })}
      </div>
      {recall && (
        <div className="dm-input-area">
          <PendingChip pending={input.pending} idleText={phase === 'review' ? 'round complete' : `card ${pos + 1} of ${len}: rank then suit · Space to pass`} />
          <Palette pending={input.pending} used={used} onPick={enter} disabled={phase !== 'recall'} />
        </div>
      )}
    </div>
  );
}

function SeqHeader({ s, best, onRecall, onNext }) {
  const { phase, len, round, perfect, entries, cards, slips } = s;
  if (phase === 'deal' || phase === 'study') {
    return (
      <div className="dm-head">
        <div className="dm-head-title">Round {round} · memorise <b>{len}</b> cards in order</div>
        <div className="dm-head-sub">
          {phase === 'deal' ? 'dealing…' : <>study · <button type="button" className="dm-link" onClick={onRecall}><kbd>Space</kbd> recall now</button></>}
          {best ? <span className="dm-head-best">best {best}</span> : null}
        </div>
        <div className="dm-timebar">
          {phase === 'study' && <i key={round} style={{ animationDuration: `${studyMs(len)}ms` }} />}
        </div>
      </div>
    );
  }
  if (phase === 'recall') {
    return (
      <div className="dm-head">
        <div className="dm-head-title">Recall the <b>{len}</b> cards in order</div>
        <div className="dm-head-sub">the highlighted slot is next</div>
      </div>
    );
  }
  const wrong = cards.map((c, i) => (entries[i] === c ? null : i + 1)).filter(Boolean);
  const over = slips >= MAX_SLIPS;
  return (
    <div className={`dm-head dm-review ${perfect ? 'good' : 'bad'}`}>
      <div className="dm-head-title">
        {perfect ? <>Perfect! <b>{len}</b> / {len}</> : <><b>{len - wrong.length}</b> / {len} right</>}
      </div>
      <div className="dm-head-sub">
        {perfect ? `next round: ${Math.min(52, len + 1)} cards` : `missed position${wrong.length > 1 ? 's' : ''} ${wrong.join(', ')} · same length again`}
        {' · '}
        <button type="button" className="dm-link" onClick={onNext}><kbd>Enter</kbd> {over ? 'see summary' : 'next round'}</button>
      </div>
      {!perfect && <div className="dm-slips">{over ? '3 slips: session complete' : `slip ${slips} of ${MAX_SLIPS}`}</div>}
    </div>
  );
}
