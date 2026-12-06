import { useCallback, useRef } from 'react';
import { useTypingSession, liveStats, wordProgress } from '../typing-core/index.js';
import { sfx } from './sound.js';

// Warp mode: survive each checkpoint and the run extends to the next one.
export const STAGES = [10, 15, 20, 30, 60, 120];
// Minimum pace (words / minute) per stage in warp mode. Slower than this and
// the incoming obstacle reaches the ship before you finish the word.
const PACE = [12, 16, 20, 25, 30, 35];

/** Warp Type rules on top of the shared typing session. */
export function useWarpGame(cfg, engineRef) {
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const session = useRef(null);
  const eng = () => engineRef.current;

  const syncHud = useCallback(() => {
    const st = session.current?.ref.current;
    if (!st) return;
    engineRef.current?.setHud({ shields: st.shields, maxShields: cfgRef.current.shields || Infinity, score: st.score, combo: st.combo });
  }, [engineRef]);

  const damage = (st) => {
    st.combo = 0; st.hits++;
    sfx.hit();
    if (Number.isFinite(st.shields)) {
      st.shields--;
      if (st.shields <= 0) { syncHud(); session.current.finish('destroyed'); return; }
    }
    syncHud();
  };

  session.current = useTypingSession({
    list: cfg.list,
    initState: () => ({
      shields: cfgRef.current.shields || Infinity, combo: 0, maxCombo: 0, score: 0,
      stage: 0, pace: -1.5, consumed: new Set(), hits: 0,
    }),
    onRestart: () => { eng()?.reset(); syncHud(); },
    onStart: () => eng()?.start(),
    onChar: (st, ok) => (ok ? sfx.key() : sfx.wrong()),
    onWord: (st, { index, word, ok }) => {
      if (ok) {
        st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo);
        st.score += word.length * 10 + st.combo * 2;
        const laser = st.combo % 5 === 0;
        eng()?.resolve(index, laser ? 'laser' : 'dodge');
        if (laser) sfx.laser(); else sfx.dodge();
        syncHud();
      } else {
        eng()?.resolve(index, 'hit');
        damage(st);
      }
    },
    onTick: (st, { now, dt, secs }) => {
      const c = cfgRef.current, e = eng();
      if (st.status === 'running') {
        if (c.mode === 'warp') {
          st.pace = Math.max(st.pace, st.wi - 1); // at most one word of buffer
          st.pace += dt * PACE[Math.min(st.stage, PACE.length - 1)] / 60;
          // too slow: the next unresolved obstacle reached the ship before its word was typed
          let j = st.wi;
          while (st.consumed.has(j)) j++;
          if (st.pace >= j + 1) {
            st.consumed.add(j);
            e?.resolve(j, 'hit');
            damage(st);
          }
          if (st.status === 'running' && secs >= STAGES[st.stage]) {
            st.stage++;
            st.score += 100 * st.stage;
            sfx.stage();
            if (st.stage >= STAGES.length) session.current.finish('complete');
            else { e?.checkpoint(`CHECKPOINT ${STAGES[st.stage - 1]}S`); syncHud(); }
          }
        } else if (secs >= c.time) {
          session.current.finish('time');
        }
      }
      if (e) {
        const running = st.status === 'running';
        e.setTrack(Math.max(wordProgress(st), running && c.mode === 'warp' ? st.pace : 0));
        e.setWpm(running ? liveStats(st, now).wpm : 0);
      }
    },
    onFinish: (st, reason, base) => {
      const c = cfgRef.current;
      const key = `warptype_best_${c.mode === 'warp' ? 'warp' : 'time' + c.time}`;
      const prevBest = +(localStorage.getItem(key) || 0);
      const best = Math.max(prevBest, Math.round(base.wpm));
      localStorage.setItem(key, best);
      eng()?.finish(reason);
      if (reason === 'destroyed') sfx.boom();
      return {
        score: st.score | 0, maxCombo: st.maxCombo, stage: st.stage, hits: st.hits,
        best, newBest: Math.round(base.wpm) > prevBest && base.wpm > 0, mode: c.mode, time: c.time,
      };
    },
  });

  return { ...session.current, syncHud };
}
