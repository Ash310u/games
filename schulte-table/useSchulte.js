import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx, tone } from '../kit/index.js';
import { buildRound, cfgKey, pushHistory } from './logic.js';

const softTick = () => tone(1250 + Math.random() * 120, 0.05, 'sine', 0.04, 1500);
const softMiss = () => tone(210, 0.14, 'triangle', 0.05, 140);

function fresh(settings, phase = 'idle', runId = 0) {
  const round = buildRound(settings.size, settings.variant);
  return {
    phase, round, settings, runId,
    step: 0, found: new Array(round.cells.length).fill(false),
    errors: 0, start: phase === 'play' ? performance.now() : 0, end: 0,
    hit: null, wrong: null, flashN: 0, result: null,
  };
}

/**
 * Game state for one table. State changes are computed imperatively from a ref
 * so sounds and history writes happen exactly once per action.
 */
export default function useSchulte(settings) {
  const [s, setS] = useState(() => fresh(settings));
  const ref = useRef(s);
  const commit = useCallback((next) => { ref.current = next; setS(next); }, []);

  // While idle, keep the (blurred) table behind the start card in sync with the settings.
  useEffect(() => {
    if (ref.current.phase === 'idle') commit(fresh(settings));
  }, [settings, commit]);

  const start = useCallback(() => {
    commit(fresh(settings, 'play', ref.current.runId + 1));
    sfx.step();
  }, [settings, commit]);

  const select = useCallback((idx) => {
    const cur = ref.current;
    if (cur.phase !== 'play' || idx < 0 || idx >= cur.found.length) return;
    if (cur.found[idx]) return; // already found: ignore
    const flashN = cur.flashN + 1;
    if (cur.round.order[cur.step] !== idx) {
      softMiss();
      commit({ ...cur, errors: cur.errors + 1, wrong: idx, flashN });
      return;
    }
    const found = cur.found.slice();
    found[idx] = true;
    const step = cur.step + 1;
    if (step < found.length) {
      softTick();
      commit({ ...cur, found, step, hit: idx, wrong: null, flashN });
      return;
    }
    // Finished the table.
    const end = performance.now();
    const time = Math.round((end - cur.start) / 10) / 100;
    const key = cfgKey(cur.settings);
    const history = pushHistory(key, { t: time, e: cur.errors, at: Date.now() });
    sfx.win();
    commit({
      ...cur, found, step, hit: idx, wrong: null, flashN, end, phase: 'over',
      result: { time, errors: cur.errors, avg: time / found.length, key, history, settings: cur.settings },
    });
  }, [commit]);

  return { state: s, start, select };
}
