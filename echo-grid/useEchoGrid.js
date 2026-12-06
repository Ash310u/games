import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, useBest } from '../kit/index.js';
import { MAX_LIVES, sizeFor, lengthFor, speedFor, makeSequence } from './logic.js';

const INITIAL = {
  phase: 'idle', // idle | watch | input | success | fail | over
  round: 1,
  size: 3,
  seq: [],
  pos: 0, // how many steps the player has repeated
  score: 0,
  lives: MAX_LIVES,
  lit: null, // currently glowing tile index
  litKind: null, // watch | press | hint
  watchStep: -1, // index of the step currently shown (for tests / progress)
  grew: false, // grid just grew this round
  newBest: false,
  mistakes: 0,
};

/**
 * Game state machine. State lives in a ref (so timers always see the latest)
 * and is mirrored into React state for rendering.
 */
export default function useEchoGrid() {
  const [best, recordBest] = useBest('echo-grid');
  const [state, setState] = useState(INITIAL);
  const ref = useRef(INITIAL);
  const timers = useRef([]);

  const update = useCallback((patch) => {
    ref.current = { ...ref.current, ...patch };
    setState(ref.current);
  }, []);

  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const clearTimers = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  useEffect(() => clearTimers, [clearTimers]);

  /** Start (or replay) a round with a fresh sequence, then play it back. */
  const beginRound = useCallback((round) => {
    clearTimers();
    const size = sizeFor(round);
    const grew = size !== ref.current.size && round > 1;
    const seq = makeSequence(lengthFor(round), size * size);
    const speed = speedFor(round);
    update({ phase: 'watch', round, size, seq, pos: 0, lit: null, litKind: null, watchStep: -1, grew });

    let t = grew ? 1300 : 750;
    seq.forEach((tile, i) => {
      later(() => { update({ lit: tile, litKind: 'watch', watchStep: i, grew: false }); sfx.light(tile); }, t);
      later(() => update({ lit: null, litKind: null }), t + speed);
      t += speed + Math.max(110, speed * 0.4);
    });
    later(() => update({ phase: 'input', watchStep: -1, grew: false }), t);
  }, [clearTimers, later, update]);

  const start = useCallback(() => {
    clearTimers();
    ref.current = { ...INITIAL };
    beginRound(1);
  }, [beginRound, clearTimers]);

  const press = useCallback((tile) => {
    const s = ref.current;
    if (s.phase !== 'input' || tile < 0 || tile >= s.size * s.size) return;
    clearTimers();

    if (s.seq[s.pos] === tile) {
      const pos = s.pos + 1;
      sfx.light(tile);
      update({ pos, lit: tile, litKind: 'press' });
      if (pos === s.seq.length) {
        update({ phase: 'success', score: s.score + s.seq.length });
        later(() => { update({ lit: null }); sfx.ok(); }, 220);
        later(() => beginRound(s.round + 1), 1150);
      } else {
        later(() => update({ lit: null, litKind: null }), 220);
      }
      return;
    }

    // Wrong: reveal the right tile, shake, lose a life.
    sfx.bad();
    const lives = s.lives - 1;
    update({ phase: 'fail', lives, lit: s.seq[s.pos], litKind: 'hint', mistakes: s.mistakes + 1 });
    if (lives <= 0) {
      later(() => {
        const newBest = recordBest(ref.current.score);
        sfx.lose();
        update({ phase: 'over', lit: null, litKind: null, newBest });
      }, 1300);
    } else {
      later(() => beginRound(s.round), 1500);
    }
  }, [beginRound, clearTimers, later, recordBest, update]);

  return { state, best, start, press };
}
