import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, shuffle } from '../kit/index.js';
import { DECK, cardLabel } from './cards.js';
import { addConfusion } from './confusions.js';
import { PlayingCard } from './Card.jsx';
import { PendingChip } from './Palette.jsx';
import useCardInput from './useCardInput.js';
import useTimers from './useTimers.js';

export const START_SIZE = 12;
const MAX_SIZE = 50;
const MAX_SLIPS = 3;
const showMs = (n) => Math.max(520, 1000 - (n - START_SIZE) * 22);

/** Deal n cards from a shuffled deck, keep one back as the missing card, build look-alike candidates. */
function makeRound(n) {
  const pool = shuffle(DECK).slice(0, n + 1);
  const missing = pool[n];
  const shown = pool.slice(0, n);
  const k = n < 20 ? 6 : 8;
  const similar = shuffle(shown.filter((c) => c[0] === missing[0] || c[1] === missing[1]));
  const rest = shuffle(shown.filter((c) => !similar.includes(c)));
  const picks = [...similar.slice(0, Math.ceil((k - 1) / 2)), ...rest].slice(0, k - 1);
  if (picks.length < k - 1) picks.push(...similar.slice(Math.ceil((k - 1) / 2), Math.ceil((k - 1) / 2) + k - 1 - picks.length));
  return { shown, missing, candidates: shuffle([missing, ...picks]) };
}

const INITIAL = {
  phase: 'show', // show | ask | review
  round: 1, size: START_SIZE, shown: [], missing: null, candidates: [], idx: -1, pick: null, cursor: 0,
  slips: 0, right: 0, total: 0, largest: 0, newBest: false, shake: 0,
};

/** Cards flash by one at a time; pick the one card that was never shown. */
export default function MissingMode({ api, onStats, onEnd, best, recordBest }) {
  const [s, setS] = useState(INITIAL);
  const ref = useRef(INITIAL);
  const { later, clear } = useTimers();
  const update = useCallback((patch) => { ref.current = { ...ref.current, ...patch }; setS(ref.current); }, []);

  const beginRound = useCallback((round, size) => {
    clear();
    const r = makeRound(size);
    update({ phase: 'show', round, size, ...r, idx: -1, pick: null, cursor: 0 });
    const step = showMs(size);
    r.shown.forEach((_, i) => later(() => { update({ idx: i }); sfx.tick(); }, 600 + i * step));
    later(() => { update({ phase: 'ask', idx: -1 }); sfx.step(); }, 600 + size * step + 150);
  }, [clear, later, update]);

  useEffect(() => { beginRound(1, START_SIZE); }, [beginRound]);

  const answer = useCallback((id) => {
    const st = ref.current;
    if (st.phase !== 'ask') return;
    if (!st.candidates.includes(id)) { update({ shake: st.shake + 1 }); sfx.step(); return; }
    const ok = id === st.missing;
    let { largest, newBest, slips } = st;
    if (ok) {
      sfx.ok();
      largest = Math.max(largest, st.size);
      if (recordBest(st.size)) newBest = true;
    } else {
      sfx.bad();
      addConfusion(id, st.missing);
      slips += 1;
    }
    update({ phase: 'review', pick: id, ok, largest, newBest, slips, right: st.right + (ok ? 1 : 0), total: st.total + 1 });
  }, [recordBest, update]);

  const input = useCardInput(answer);

  const finish = useCallback(() => {
    clear();
    const st = ref.current;
    onEnd({
      eyebrow: st.newBest ? 'new best!' : 'session complete',
      title: st.newBest ? `New best: ${st.largest} cards` : 'Missing card',
      stats: [
        { label: 'largest set solved', value: st.largest || '–', big: true },
        { label: 'rounds', value: st.total },
        { label: 'accuracy', value: st.total ? `${Math.round((st.right / st.total) * 100)}%` : '–' },
      ],
    });
  }, [clear, onEnd]);

  const next = useCallback(() => {
    const st = ref.current;
    if (st.slips >= MAX_SLIPS) { finish(); return; }
    beginRound(st.round + 1, st.ok ? Math.min(MAX_SIZE, st.size + 2) : st.size);
  }, [beginRound, finish]);

  const onKey = (e) => {
    const { phase, candidates } = ref.current;
    if (phase === 'ask') {
      if (input.handleKey(e)) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const d = e.key === 'ArrowLeft' ? -1 : 1;
        update({ cursor: (ref.current.cursor + d + candidates.length) % candidates.length });
        sfx.tick();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) answer(candidates[ref.current.cursor]);
      }
      return;
    }
    if (phase === 'review' && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) next(); }
  };
  api.current = { onKey, finish };

  const { phase, round, size, shown, missing, candidates, idx, pick, cursor, ok, slips, right, total, shake } = s;
  useEffect(() => {
    onStats({ round, accuracy: total ? Math.round((right / total) * 100) : null, extra: [{ label: 'set', value: size }, { label: 'slips', value: `${slips}/${MAX_SLIPS}`, tone: slips ? 'bad' : '' }] });
  }, [onStats, round, right, total, size, slips]);

  return (
    <div className="dm-mode dm-miss" data-phase={phase} data-missing={phase === 'review' ? missing : ''}>
      {phase === 'show' ? (
        <>
          <div className="dm-head">
            <div className="dm-head-title">Round {round} · watch <b>{size}</b> cards</div>
            <div className="dm-head-sub">one card from the set is held back… spot which{best ? <span className="dm-head-best">best {best}</span> : null}</div>
          </div>
          <div className="dm-miss-stage">
            <div className="dm-miss-pile" style={{ '--n': Math.max(0, size - idx - 1) }}>
              <PlayingCard w={118} down />
            </div>
            <div className="dm-miss-show">
              {idx >= 0 && <PlayingCard key={idx} id={shown[idx]} w={180} className="dm-miss-flash" data-card={shown[idx]} />}
            </div>
          </div>
          <div className="dm-miss-progress"><i style={{ width: `${((idx + 1) / size) * 100}%` }} /><span>{Math.max(0, idx + 1)} / {size}</span></div>
        </>
      ) : (
        <>
          <div className={`dm-head ${phase === 'review' ? `dm-review ${ok ? 'good' : 'bad'}` : ''}`}>
            <div className="dm-head-title">
              {phase === 'ask' ? <>Which card was <b>not</b> shown?</> : ok ? <>Spot on! <b>{cardLabel(missing)}</b> was missing</> : <>It was <b>{cardLabel(missing)}</b></>}
            </div>
            <div className="dm-head-sub">
              {phase === 'ask'
                ? <>type it (rank then suit), or <kbd>←</kbd><kbd>→</kbd> + <kbd>Space</kbd>, or click</>
                : <>{ok ? `next set: ${Math.min(MAX_SIZE, size + 2)} cards` : slips >= MAX_SLIPS ? '3 slips: session complete' : `slip ${slips} of ${MAX_SLIPS} · same size again`} · <kbd>Enter</kbd> {slips >= MAX_SLIPS ? 'see summary' : 'next round'}</>}
            </div>
          </div>
          <div className={`dm-miss-cands ${shake ? 'shake' : ''}`} key={shake}>
            {candidates.map((id, i) => {
              const cls = phase === 'review' ? (id === missing ? 'is-right' : id === pick ? 'is-wrong' : 'is-dim') : i === cursor ? 'is-cursor' : '';
              return (
                <PlayingCard key={id} id={id} w={candidates.length > 6 ? 108 : 124} className={`dm-cand ${cls}`} data-card={id} onClick={() => answer(id)} style={{ animationDelay: `${i * 45}ms` }} />
              );
            })}
          </div>
          {phase === 'ask' && <PendingChip pending={input.pending} idleText="or type it: rank then suit" />}
        </>
      )}
    </div>
  );
}
