import { SNIPPETS, LANGS, CATS } from './snippets.js';
import { pick } from '../kit/index.js';

export const LIVES = 3;
export const ROUNDS_PER_LEVEL = 4;

export const levelFor = (done) => 1 + Math.floor(done / ROUNDS_PER_LEVEL);
/** Seconds per snippet: 30s at level 1, down to 15s. */
export const timeFor = (level) => Math.max(15, 32 - 2 * level);

/** Bug difficulties allowed at a level: 1 → 1-2 → 2 → 2-3 → 3. */
function diffsFor(level) {
  if (level <= 1) return [1];
  if (level === 2) return [1, 2];
  if (level === 3) return [2];
  if (level === 4) return [2, 3];
  return [3];
}

export function poolFor(langIds) {
  const allowed = LANGS.filter((l) => langIds.includes(l.id)).flatMap((l) => l.match);
  return SNIPPETS.filter((s) => allowed.includes(s.lang));
}

/**
 * Next snippet: unseen and at the level's difficulty if possible, else the unseen one
 * closest in difficulty, else start over (never repeating the one just played).
 */
export function nextSnippet(pool, level, seen, lastId) {
  const diffs = diffsFor(level);
  const target = Math.max(...diffs);
  const unseen = pool.filter((s) => !seen.has(s.id));
  let cands = unseen.filter((s) => diffs.includes(s.diff));
  if (!cands.length && unseen.length) {
    const gap = Math.min(...unseen.map((s) => Math.abs(s.diff - target)));
    cands = unseen.filter((s) => Math.abs(s.diff - target) === gap);
  }
  if (!cands.length) {
    cands = pool.filter((s) => s.id !== lastId && diffs.includes(s.diff));
    if (!cands.length) cands = pool.filter((s) => s.id !== lastId);
    if (!cands.length) cands = pool;
    return { snippet: pick(cands), reset: true };
  }
  return { snippet: pick(cands), reset: false };
}

/** Points for a correct pick: difficulty, time left and the running streak. */
export function pointsFor(diff, left, limit, streak, practice) {
  const base = 50 * diff;
  const time = practice ? 0 : Math.round((50 * left) / limit);
  return base + time + 10 * Math.min(streak, 5);
}

/** [{ cat, label, ok, total }] sorted by most played. */
export function byCategory(log) {
  const m = new Map();
  for (const { cat, ok } of log) {
    const e = m.get(cat) ?? { cat, label: CATS[cat], ok: 0, total: 0 };
    e.total += 1;
    if (ok) e.ok += 1;
    m.set(cat, e);
  }
  return [...m.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
}
