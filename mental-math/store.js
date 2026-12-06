// localStorage persistence: per-fact response stats, session history, settings.
const STATS_KEY = 'mental-math_facts';
const HIST_KEY = 'mental-math_history';
const PREFS_KEY = 'mental-math_prefs';
const MAX_FACTS = 800;
const MAX_HIST = 30;
// Long pauses (looking away mid-practice) shouldn't wreck a fact's average.
const CAP_MS = 15000;

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v && typeof v === 'object' ? v : fallback;
  } catch {
    return fallback;
  }
}
const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* quota */ } };

export const loadStats = () => load(STATS_KEY, {});
export const saveStats = (stats) => {
  const keys = Object.keys(stats);
  if (keys.length > MAX_FACTS) {
    keys.sort((a, b) => stats[a].at - stats[b].at).slice(0, keys.length - MAX_FACTS).forEach((k) => delete stats[k]);
  }
  save(STATS_KEY, stats);
};

/** Fold one answer into a fact's stats (mutates and returns the map). */
export function recordFact(stats, f, ok, ms) {
  const s = stats[f.key] ?? { s: f.set, q: f.q, a: f.a, n: 0, c: 0, t: 0, w: 0 };
  s.n += 1;
  if (ok) { s.c += 1; s.t += Math.min(ms, CAP_MS); } else s.w += 1;
  s.lw = ok ? 0 : 1;
  s.at = Date.now();
  stats[f.key] = s;
  return stats;
}

export const loadHistory = () => load(HIST_KEY, {});
export function pushHistory(setId, entry) {
  const h = loadHistory();
  h[setId] = [...(h[setId] ?? []), entry].slice(-MAX_HIST);
  save(HIST_KEY, h);
  return h[setId];
}

export const loadPrefs = () => load(PREFS_KEY, {});
export const savePrefs = (p) => save(PREFS_KEY, p);
