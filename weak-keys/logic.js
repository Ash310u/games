import { WORDS } from './words.js';

/*
  Per-key profile, persisted across sessions:
    { v, sessions, keys: { a: { n, err, lat, latN } }, bigrams: { th: misses } }
  n = attempts, err = misses, lat = summed ms since the previous keystroke (clean keys only).
*/

export const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
export const DRILL_LEN = 30;
const STORE = 'weak-keys_profile';
const DECAY = 0.9;        // older sessions fade so the profile tracks your current hands
const MIN_KEY = 4;        // attempts before a key counts as measured
const CALIBRATE = 100;    // total attempts before drills start targeting keys

export const emptyKey = () => ({ n: 0, err: 0, lat: 0, latN: 0 });
export const emptyProfile = () => ({ v: 1, sessions: 0, keys: {}, bigrams: {} });

export function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(STORE));
    if (p && p.v === 1 && p.keys) return p;
  } catch { /* corrupted: start over */ }
  return emptyProfile();
}
export const saveProfile = (p) => localStorage.setItem(STORE, JSON.stringify(p));
export const clearProfile = () => localStorage.removeItem(STORE);

export const totalAttempts = (p) => LETTERS.reduce((s, c) => s + (p.keys[c]?.n ?? 0), 0);
export const isCalibrating = (p) => totalAttempts(p) < CALIBRATE;

/** Fold a session into the stored profile (old data decays a little). */
export function mergeProfile(prev, sess, decay = DECAY) {
  const out = { v: 1, sessions: prev.sessions + 1, keys: {}, bigrams: {} };
  for (const c of LETTERS) {
    const a = prev.keys[c], b = sess.keys[c];
    if (!a && !b) continue;
    const k = emptyKey();
    for (const f of ['n', 'err', 'lat', 'latN']) k[f] = (a?.[f] ?? 0) * decay + (b?.[f] ?? 0);
    out.keys[c] = k;
  }
  const bg = new Set([...Object.keys(prev.bigrams), ...Object.keys(sess.bigrams)]);
  for (const g of bg) {
    const v = (prev.bigrams[g] ?? 0) * decay + (sess.bigrams[g] ?? 0);
    if (v >= 0.3) out.bigrams[g] = Math.round(v * 100) / 100;
  }
  return out;
}

/** Readable numbers for one key; null when there is too little data. */
export function keyInfo(k) {
  if (!k || k.n < MIN_KEY) return null;
  const errRate = (k.err + 0.3) / (k.n + 6);           // small prior so 1 slip in 5 isn't 20%
  const lat = (k.lat + 260 * 2) / (k.latN + 2);
  const w = clamp01(0.65 * (errRate / 0.12) + 0.35 * ((lat - 150) / 300));
  return { n: Math.round(k.n), miss: k.n ? k.err / k.n : 0, errRate, lat, w };
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** 0 (strong) .. 1 (weak) for every letter, plus whether it is measured. */
export function weaknessMap(p) {
  const out = {};
  for (const c of LETTERS) {
    const info = keyInfo(p.keys[c]);
    out[c] = info ? info.w : null;
  }
  return out;
}

export function topBigrams(p, n = 4) {
  return Object.entries(p.bigrams)
    .filter(([, v]) => v >= 1.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([g]) => g);
}

/** The keys the next drill targets: the weakest measured keys; unmeasured ones get explored.
   Deterministic, so the focus shown on the menu is the focus you get. */
export function focusKeys(p, n = 3) {
  if (isCalibrating(p)) return [];
  const wm = weaknessMap(p);
  return LETTERS
    .map((c, i) => ({ c, w: wm[c] ?? 0.42, i }))
    .sort((a, b) => b.w - a.w || a.i - b.i)
    .slice(0, n)
    .map((x) => x.c);
}

// ---------- drill generation ----------

const POOL = WORDS.filter((w) => w.length >= 2 && w.length <= 9);
const COMMON = POOL.slice(0, 900);
const BY_LETTER = Object.fromEntries(LETTERS.map((c) => [c, POOL.filter((w) => w.includes(c))]));
const rnd = (n) => Math.floor(Math.random() * n);
const pickOne = (a) => a[rnd(a.length)];

function weightedPick(items, weight) {
  const total = items.reduce((s, x) => s + weight(x), 0);
  let r = Math.random() * total;
  for (const x of items) { r -= weight(x); if (r <= 0) return x; }
  return items[items.length - 1];
}

const count = (w, c) => { let n = 0; for (const ch of w) if (ch === c) n++; return n; };

/**
 * Build one drill: ~70% of words contain a focus key (preferring words that hit
 * several weak keys), some drill missed bigrams, the rest are weakness-weighted filler.
 */
export function makeDrill(p, len = DRILL_LEN) {
  const focus = focusKeys(p);
  const used = new Set();
  const words = [];
  const fresh = (list, tries = 8) => {
    let w = pickOne(list);
    for (let i = 0; i < tries && (used.has(w) || w === words[words.length - 1]); i++) w = pickOne(list);
    return w;
  };

  if (!focus.length) {
    // Calibration: everyday words, plus a few that touch the rare keys so every key gets measured.
    const rare = ['q', 'z', 'x', 'j', 'k', 'v'];
    rare.forEach((c) => { const w = fresh(BY_LETTER[c].filter((x) => x.length <= 6)); used.add(w); words.push(w); });
    while (words.length < len) { const w = fresh(COMMON); used.add(w); words.push(w); }
    return { words: shuffleArr(words), focus, bigrams: [], calibrating: true };
  }

  const wm = weaknessMap(p);
  const weak = (c) => wm[c] ?? 0.42;
  const fw = Object.fromEntries(focus.map((c) => [c, 0.3 + weak(c)]));
  const bigrams = topBigrams(p);
  const scoreWord = (w) => {
    let s = 0;
    for (const c of new Set(w)) s += (fw[c] ? 3 * Math.min(2, count(w, c)) : 0) + weak(c) * 0.3;
    return s - Math.max(0, w.length - 7) * 0.4;
  };
  const bestOf = (list, k) => {
    let best = null, bs = -Infinity;
    for (let i = 0; i < k; i++) {
      const w = fresh(list, 3), s = scoreWord(w) + Math.random() * 0.8;
      if (s > bs) { bs = s; best = w; }
    }
    return best;
  };

  while (words.length < len) {
    const r = Math.random();
    let w;
    if (r < 0.15 && bigrams.length) {
      const g = pickOne(bigrams);
      const list = POOL.filter((x) => x.includes(g));
      if (list.length) w = bestOf(list, 3);
    }
    if (!w && r < 0.82) w = bestOf(BY_LETTER[weightedPick(focus, (c) => fw[c])], 6);
    if (!w) w = bestOf(COMMON, 4);
    used.add(w);
    words.push(w);
  }
  return { words, focus, bigrams, calibrating: false };
}

function shuffleArr(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Per-key change of this drill against your history before it. */
export function compareSession(prev, sess) {
  const rows = [];
  for (const c of LETTERS) {
    const s = sess.keys[c];
    const before = keyInfo(prev.keys[c]);
    if (!s || s.n < 3 || !before) continue;
    const now = keyInfo({ ...s, n: Math.max(s.n, MIN_KEY) });
    rows.push({ c, before, now, delta: now.w - before.w });
  }
  const improved = rows.filter((r) => r.delta < -0.04).sort((a, b) => a.delta - b.delta).slice(0, 5);
  const worse = rows.filter((r) => r.delta > 0.04).sort((a, b) => b.delta - a.delta).slice(0, 5);
  return { improved, worse };
}
