import { useCallback, useEffect, useRef, useState } from 'react';
import { useBest, useRaf, sfx, tone, rand } from '../kit/index.js';

// ---- tuning -------------------------------------------------------------
export const LIVES = 5;
const CAP = 72;              // keycap size in px
const RING_MAX = 2.7;        // ring scale at spawn (closes to 1)
const EDGE = 122;            // keep targets (and their open rings) inside the stage
const MIN_GAP = 150;         // min distance between target centres
const RAMP_MS = 110000;      // time to reach max difficulty
const FADE_MS = 520;         // hit animation length
const MISS_MS = 760;         // miss animation length
const GRADES = [             // by ring progress at the moment of the press
  { at: 0.8, name: 'PERFECT', pts: 300 },
  { at: 0.55, name: 'GOOD', pts: 150 },
  { at: 0, name: 'OK', pts: 60 },
];
const MISFIRE_PENALTY = 25;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - (1 - t) * (1 - t) * 0.35 - (1 - t) * 0.65; // gentle, mostly linear
export const multFor = (combo) => Math.min(8, 1 + Math.floor(combo / 8));

function difficulty(t) {
  const d = ease(Math.min(1, t / RAMP_MS));
  return {
    interval: lerp(1100, 380, d),
    approach: lerp(1800, 750, d),
    maxAlive: 2 + Math.floor(d * 3.5),
    doubleChance: t > 22000 ? 0.1 + 0.12 * d : 0,
    // later on, keys sometimes arrive in small staggered clusters
    clusterChance: t > 30000 ? 0.15 + 0.3 * d : 0,
    clusterMax: d > 0.6 ? 3 : 2,
  };
}

const freshGame = () => ({
  t: 0, nextSpawn: 600, nextId: 1, targets: [], fx: [],
  score: 0, combo: 0, maxCombo: 0, hits: 0, misses: 0, misfires: 0, perfects: 0, lives: LIVES,
});

const hudOf = (g) => {
  const tries = g.hits + g.misses + g.misfires;
  return {
    score: g.score, combo: g.combo, mult: multFor(g.combo), lives: g.lives,
    acc: tries ? Math.round((g.hits / tries) * 100) : 100,
    maxCombo: g.maxCombo, perfects: g.perfects, hits: g.hits,
  };
};

/** Game engine: per-frame state lives in refs; React only re-renders on structural changes. */
export function useKeyPop() {
  const [phase, setPhase] = useState('ready'); // ready | playing | over
  const [hud, setHud] = useState(() => hudOf(freshGame()));
  const [, setVersion] = useState(0);
  const [best, recordBest] = useBest('key-pop');
  const [newBest, setNewBest] = useState(false);
  const [misfire, setMisfire] = useState(null); // { n, letter } to retrigger the flash

  const game = useRef(freshGame());
  const nodes = useRef(new Map()); // target id -> DOM element
  const field = useRef(null);      // playfield element (for size)
  const size = useRef({ w: 900, h: 520 });

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const syncHud = useCallback(() => setHud(hudOf(game.current)), []);

  useEffect(() => {
    const el = field.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => { size.current = { w: e.contentRect.width, h: e.contentRect.height }; });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const register = useCallback((id, el) => {
    if (el) nodes.current.set(id, el); else nodes.current.delete(id);
  }, []);

  const addFx = (g, fx) => g.fx.push({ id: g.nextId++, endAt: g.t + 800, ...fx });

  const spawn = (g, diff, extra = 0) => {
    const used = new Set(g.targets.filter((t) => t.state === 'live').map((t) => t.letter));
    const free = [...ALPHABET].filter((c) => !used.has(c));
    const { w, h } = size.current;
    const spanX = Math.max(1, w - EDGE * 2), spanY = Math.max(1, h - EDGE * 2);
    for (let i = 0; i < 40; i++) {
      const x = EDGE + Math.random() * spanX, y = EDGE + Math.random() * spanY;
      // every target on screen (dying ones too) keeps its space
      if (g.targets.some((t) => Math.hypot(t.x - x, t.y - y) < MIN_GAP)) continue;
      const double = Math.random() < diff.doubleChance;
      g.targets.push({
        id: g.nextId++, letter: free[rand(free.length)], x, y,
        born: g.t, approach: (double ? diff.approach * 1.25 : diff.approach) + extra,
        hitsLeft: double ? 2 : 1, double, state: 'live', endAt: 0,
      });
      return true;
    }
    return false;
  };

  const endGame = (g) => {
    setPhase('over');
    sfx.lose();
    setNewBest(g.score > 0 && recordBest(g.score));
  };

  const miss = (g, t) => {
    t.state = 'miss';
    t.endAt = g.t + MISS_MS;
    g.misses++; g.combo = 0; g.lives--;
    sfx.bad();
    addFx(g, { kind: 'label', x: t.x, y: t.y, grade: 'MISS', text: 'MISS' });
  };

  const hit = (g, t, p) => {
    const grade = GRADES.find((gr) => p >= gr.at);
    g.combo++; g.hits++;
    g.maxCombo = Math.max(g.maxCombo, g.combo);
    if (grade.name === 'PERFECT') g.perfects++;
    const pts = grade.pts * (t.double ? 2 : 1) * multFor(g.combo);
    g.score += pts;
    t.state = 'hit';
    t.grade = grade.name;
    t.endAt = g.t + FADE_MS;
    sfx.pop();
    if (grade.name === 'PERFECT') setTimeout(() => tone(1320, 0.08, 'sine', 0.035, 1760), 40);
    const n = grade.name === 'PERFECT' ? 14 : 9;
    const sparks = Array.from({ length: n }, (_, i) => {
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 50 + Math.random() * 50;
      return { dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist, s: 4 + Math.random() * 5 };
    });
    addFx(g, { kind: 'burst', x: t.x, y: t.y, sparks });
    addFx(g, { kind: 'label', x: t.x, y: t.y, grade: grade.name, text: grade.name, pts });
  };

  const press = (letter) => {
    const g = game.current;
    const t = g.targets.find((x) => x.state === 'live' && x.letter === letter);
    if (!t) {
      g.misfires++; g.combo = 0;
      g.score = Math.max(0, g.score - MISFIRE_PENALTY);
      tone(180, 0.09, 'square', 0.03, 120);
      setMisfire((m) => ({ n: (m?.n ?? 0) + 1, letter }));
    } else if (t.hitsLeft > 1) {
      t.hitsLeft--;
      sfx.tick();
      tone(700, 0.04, 'triangle', 0.04);
    } else {
      hit(g, t, Math.min(1, (g.t - t.born) / t.approach));
    }
    bump(); syncHud();
  };

  const start = useCallback(() => {
    game.current = freshGame();
    nodes.current.clear();
    setNewBest(false);
    setMisfire(null);
    setPhase('playing');
    syncHud(); bump();
  }, [bump, syncHud]);

  useRaf((dt) => {
    const g = game.current;
    g.t += dt * 1000;
    let changed = false, hudChanged = false;

    for (const t of g.targets) {
      if (t.state !== 'live') continue;
      const p = (g.t - t.born) / t.approach;
      if (p >= 1) { miss(g, t); changed = hudChanged = true; continue; }
      const el = nodes.current.get(t.id);
      if (el) {
        el.firstChild.style.transform = `scale(${1 + (RING_MAX - 1) * (1 - p)})`;
        el.dataset.progress = p.toFixed(3);
        const zone = p >= GRADES[0].at ? 'perfect' : p >= GRADES[1].at ? 'good' : 'ok';
        if (el.dataset.zone !== zone) el.dataset.zone = zone;
      }
    }

    const before = g.targets.length + g.fx.length;
    g.targets = g.targets.filter((t) => t.state === 'live' || g.t < t.endAt);
    g.fx = g.fx.filter((f) => g.t < f.endAt);
    if (g.targets.length + g.fx.length !== before) changed = true;

    if (g.lives <= 0) { syncHud(); bump(); endGame(g); return; }

    if (g.t >= g.nextSpawn) {
      const diff = difficulty(g.t);
      const alive = g.targets.filter((t) => t.state === 'live').length;
      if (alive >= diff.maxAlive) g.nextSpawn = g.t + 80;
      else if (spawn(g, diff)) {
        if (Math.random() < diff.clusterChance) {
          const n = Math.min(diff.clusterMax, diff.maxAlive - alive) - 1;
          for (let k = 1; k <= n; k++) spawn(g, diff, k * 160);
        }
        g.nextSpawn = g.t + diff.interval;
        changed = true;
      }
      else g.nextSpawn = g.t + 90; // no room right now, try again shortly
    }

    if (hudChanged) syncHud();
    if (changed) bump();
  }, phase === 'playing');

  const onKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (phase !== 'playing') start();
      return;
    }
    if (phase !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
      e.preventDefault();
      if (!e.repeat) press(e.key.toLowerCase());
    }
  };

  return {
    phase, hud, best, newBest, misfire, start, onKey, register, field,
    targets: game.current.targets, fx: game.current.fx, cap: CAP, ringMax: RING_MAX,
  };
}
