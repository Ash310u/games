import { useCallback, useRef, useState } from 'react';
import { useBest, useRaf, useTextInput, sfx } from '../kit/index.js';
import { isName } from './colors.js';
import { ROUND, makePrompt, answerOf, pointsFor, phaseAt } from './prompts.js';

const PENALTY = 2;
const EMPTY = { score: 0, correct: 0, wrong: 0, streak: 0, bestStreak: 0, rtSum: 0 };

/**
 * Round logic. Per-frame time lives in refs; React state changes only on
 * answers, phase changes and whole-second ticks.
 */
export function useClash() {
  const [status, setStatus] = useState('idle'); // idle | play | over
  const [prompt, setPrompt] = useState(null);
  const [prev, setPrev] = useState(null);       // outgoing prompt, rendered for the exit animation
  const [stats, setStats] = useState(EMPTY);
  const [secs, setSecs] = useState(ROUND);
  const [phase, setPhase] = useState(0);
  const [fx, setFx] = useState(null);           // { id, kind: 'good'|'bad', text, typed }
  const [newBest, setNewBest] = useState(false);
  const [best, record] = useBest('color-clash');

  const t = useRef({ left: ROUND, elapsed: 0, secs: ROUND, shownAt: 0, overAt: 0 });
  const statsRef = useRef(EMPTY);
  const promptRef = useRef(null);
  const phaseRef = useRef(0);
  const barRef = useRef(null);                  // timer bar element, written directly each frame

  const show = useCallback((p) => {
    setPrev(promptRef.current);
    promptRef.current = p;
    t.current.shownAt = performance.now();
    setPrompt(p);
  }, []);

  const finish = useCallback(() => {
    t.current.left = 0;
    t.current.overAt = performance.now();
    setSecs(0);
    setStatus('over');
    const isBest = statsRef.current.score > 0 && record(statsRef.current.score);
    setNewBest(isBest);
    isBest ? sfx.win() : sfx.lose();
  }, [record]);

  const submit = useCallback((typed) => {
    const p = promptRef.current;
    if (!p) return;
    const rt = (performance.now() - t.current.shownAt) / 1000;
    const s = { ...statsRef.current };
    const ok = typed === answerOf(p);
    let text;
    if (ok) {
      const pts = pointsFor(rt, s.streak, phaseRef.current);
      s.score += pts; s.correct += 1; s.streak += 1; s.rtSum += rt;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      text = `+${pts}`;
      sfx.ok();
    } else {
      s.wrong += 1; s.streak = 0;
      t.current.left = Math.max(0, t.current.left - PENALTY);
      text = `−${PENALTY}s`;
      sfx.bad();
    }
    statsRef.current = s;
    setStats(s);
    setFx({ id: p.id, kind: ok ? 'good' : 'bad', text, typed });
    show(makePrompt(phaseRef.current, p));
  }, [show]);

  const input = useTextInput({
    maxLength: 8,
    onSubmit: (v) => { submit(v); input.clear(); },
    onChange: (v) => { if (isName(v)) { submit(v); input.clear(); } },
  });

  const start = useCallback(() => {
    t.current = { left: ROUND, elapsed: 0, secs: ROUND, shownAt: 0, overAt: 0 };
    statsRef.current = EMPTY;
    phaseRef.current = 0;
    promptRef.current = null;
    setStats(EMPTY); setSecs(ROUND); setPhase(0); setFx(null); setNewBest(false); setPrev(null);
    input.clear();
    show(makePrompt(0, null));
    setStatus('play');
    sfx.pop();
  }, [input, show]);

  useRaf((dt) => {
    const c = t.current;
    c.left -= dt; c.elapsed += dt;
    if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0, c.left / ROUND)})`;
    const ph = phaseAt(c.elapsed);
    if (ph !== phaseRef.current) { phaseRef.current = ph; setPhase(ph); sfx.win(); }
    const s = Math.max(0, Math.ceil(c.left));
    if (s !== c.secs) {
      if (s < c.secs && s <= 10 && s > 0) sfx.tick();
      c.secs = s;
      setSecs(s);
    }
    if (c.left <= 0) finish();
  }, status === 'play');

  const onKey = useCallback((e) => {
    if (status !== 'play') {
      // small guard so an Enter mashed at the buzzer doesn't skip the results
      if (e.key === 'Enter' && performance.now() - t.current.overAt > 600) { e.preventDefault(); start(); }
      return;
    }
    input.handleKey(e);
  }, [status, start, input]);

  return { status, prompt, prev, stats, secs, phase, fx, best, newBest, value: input.value, onKey, start, barRef };
}
