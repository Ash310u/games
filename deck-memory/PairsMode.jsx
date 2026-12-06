import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, shuffle } from '../kit/index.js';
import { RANKS, fmtTime } from './cards.js';
import { PlayingCard } from './Card.jsx';
import useTimers from './useTimers.js';

const COLS = 8;
const PAIRS = 8;

/** 8 ranks; each pair is the same rank in the same colour (7♥ + 7♦, 7♠ + 7♣), like real-deck concentration. */
function makeBoard() {
  const ranks = shuffle(RANKS).slice(0, PAIRS);
  return shuffle(ranks.flatMap((r) => (Math.random() < 0.5 ? [r + 'H', r + 'D'] : [r + 'S', r + 'C'])));
}
const isPair = (a, b) => a[0] === b[0] && (('HD'.includes(a[1]) && 'HD'.includes(b[1])) || ('SC'.includes(a[1]) && 'SC'.includes(b[1])));

const INITIAL = { cards: [], open: [], matched: [], cursor: 0, moves: 0, startAt: 0, doneMs: null, newBest: false };

/** Classic concentration: flip two cards, keep matching pairs. */
export default function PairsMode({ api, onStats, onEnd, best, recordBest }) {
  const [s, setS] = useState(() => ({ ...INITIAL, cards: makeBoard() }));
  const ref = useRef(s);
  const { later, clear } = useTimers();
  const update = useCallback((patch) => { ref.current = { ...ref.current, ...patch }; setS(ref.current); }, []);
  const [now, setNow] = useState(0);

  // Clock for the live time stat (ticks a few times per second while playing).
  const running = s.startAt > 0 && s.doneMs == null;
  useEffect(() => {
    if (!running) return undefined;
    const iv = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(iv);
  }, [running]);

  const finish = useCallback(() => {
    clear();
    const st = ref.current;
    const found = st.matched.length / 2;
    onEnd({
      eyebrow: st.newBest ? 'new best!' : st.doneMs != null ? 'board cleared' : 'session ended',
      title: st.newBest ? 'Fastest board yet' : 'Pairs',
      stats: [
        { label: st.doneMs != null ? 'time' : 'pairs found', value: st.doneMs != null ? fmtTime(st.doneMs) : `${found}/${PAIRS}`, big: true },
        { label: 'moves', value: st.moves },
        { label: 'accuracy', value: st.moves ? `${Math.round((found / st.moves) * 100)}%` : '–' },
      ],
    });
  }, [clear, onEnd]);

  const flip = useCallback((i) => {
    let st = ref.current;
    if (st.doneMs != null || st.matched.includes(i)) return;
    if (st.open.length === 2) { clear(); update({ open: [] }); st = ref.current; } // flip back a shown mismatch early
    if (st.open.includes(i)) return;
    const startAt = st.startAt || performance.now();
    const open = [...st.open, i];
    sfx.pop();
    if (open.length < 2) { update({ open, cursor: i, startAt }); return; }

    const moves = st.moves + 1;
    const [a, b] = open;
    if (!isPair(st.cards[a], st.cards[b])) {
      update({ open, cursor: i, startAt, moves });
      later(() => { sfx.step(); update({ open: [] }); }, 950);
      return;
    }
    const matched = [...st.matched, a, b];
    later(() => sfx.ok(), 120);
    if (matched.length < st.cards.length) { update({ open: [], matched, cursor: i, startAt, moves }); return; }
    const doneMs = performance.now() - startAt;
    const newBest = recordBest(Math.round(doneMs));
    update({ open: [], matched, cursor: i, startAt, moves, doneMs, newBest });
    later(() => sfx.win(), 300);
    later(finish, 1400);
  }, [clear, finish, later, recordBest, update]);

  const onKey = (e) => {
    const st = ref.current;
    const moves = { ArrowUp: -COLS, ArrowDown: COLS, ArrowLeft: -1, ArrowRight: 1 };
    if (moves[e.key] != null) {
      e.preventDefault();
      const c = st.cursor, d = moves[e.key];
      const col = c % COLS;
      if ((d === -1 && col === 0) || (d === 1 && col === COLS - 1)) return;
      const n = c + d;
      if (n >= 0 && n < st.cards.length) { update({ cursor: n }); sfx.tick(); }
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) flip(st.cursor); }
  };
  api.current = { onKey, finish };

  const { cards, open, matched, cursor, moves, startAt, doneMs } = s;
  const found = matched.length / 2;
  const elapsed = doneMs ?? (startAt ? Math.max(0, now - startAt) : 0);
  useEffect(() => {
    onStats({ round: `${found}/${PAIRS}`, accuracy: moves ? Math.round((found / moves) * 100) : null, extra: [{ label: 'moves', value: moves }, { label: 'time', value: fmtTime(elapsed) }] });
  }, [onStats, found, moves, elapsed]);

  return (
    <div className="dm-mode dm-pairs" data-done={doneMs != null ? '1' : ''}>
      <div className="dm-head">
        <div className="dm-head-title">{doneMs != null ? <>Cleared in <b>{fmtTime(doneMs)}</b></> : <>Find the <b>{PAIRS}</b> pairs</>}</div>
        <div className="dm-head-sub">a pair is the same rank in the same colour (7♥ + 7♦, K♠ + K♣){best ? <span className="dm-head-best">best {fmtTime(best)}</span> : null}</div>
      </div>
      <div className="dm-pairs-grid">
        {cards.map((id, i) => {
          const up = open.includes(i) || matched.includes(i);
          const mismatch = open.length === 2 && open.includes(i) && !isPair(cards[open[0]], cards[open[1]]);
          const cls = [
            'dm-pair',
            i === cursor && doneMs == null ? 'is-cursor' : '',
            matched.includes(i) ? 'is-matched' : '',
            mismatch ? 'is-miss' : '',
          ].join(' ');
          return <PlayingCard key={i} id={id} w={100} down={!up} className={cls} data-i={i} data-card={id} onClick={() => { update({ cursor: i }); flip(i); }} style={{ animationDelay: `${i * 35}ms` }} />;
        })}
      </div>
    </div>
  );
}
