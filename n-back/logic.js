import { rand, shuffle } from '../kit/hooks.js';

export const LETTERS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'];
export const BASE_TRIALS = 20;
export const MATCH_RATE = 0.3;
export const TRIAL_MS = 2500; // onset to onset
export const STIM_MS = 500; // square stays lit
export const WINDOW_MS = 2000; // responses accepted until here, then misses are shown
export const MIN_N = 1;
export const MAX_N = 9;
export const UP_AT = 0.8;
export const DOWN_BELOW = 0.5;

/**
 * One stream of `len` values in [0, size). Exactly `targets` trials (all at
 * index >= n) repeat the value from n steps back; every other trial is
 * guaranteed NOT to, so matches are always genuine and countable.
 */
export function genStream(len, n, size, targets) {
  const slots = shuffle(Array.from({ length: len - n }, (_, i) => i + n)).slice(0, targets);
  const isMatch = new Set(slots);
  const out = [];
  for (let i = 0; i < len; i++) {
    if (i < n) { out.push(rand(size)); continue; }
    const back = out[i - n];
    if (isMatch.has(i)) { out.push(back); continue; }
    let v = rand(size - 1);
    if (v >= back) v++; // any value except the n-back one
    out.push(v);
  }
  return out;
}

/** A block of 20 + n trials. Single mode only uses positions. */
export function genBlock(n) {
  const len = BASE_TRIALS + n;
  const targets = Math.round(BASE_TRIALS * MATCH_RATE);
  const pos = genStream(len, n, 9, targets);
  const let_ = genStream(len, n, LETTERS.length, targets);
  return pos.map((p, i) => ({
    pos: p,
    letter: LETTERS[let_[i]],
    posMatch: i >= n && pos[i - n] === p,
    letterMatch: i >= n && let_[i - n] === let_[i],
  }));
}

export const streamsFor = (mode) => (mode === 'dual' ? ['pos', 'letter'] : ['pos']);
export const matchKey = (stream) => (stream === 'pos' ? 'posMatch' : 'letterMatch');

/** Hits / misses / false alarms per stream, plus an overall accuracy. */
export function scoreBlock(trials, responses, mode) {
  const out = {};
  let good = 0, total = 0;
  for (const s of streamsFor(mode)) {
    const r = { hits: 0, misses: 0, falseAlarms: 0, targets: 0 };
    trials.forEach((t, i) => {
      const said = responses[i]?.[s];
      if (t[matchKey(s)]) { r.targets++; if (said) r.hits++; else r.misses++; } else if (said) r.falseAlarms++;
    });
    out[s] = r;
    good += r.hits;
    total += r.hits + r.misses + r.falseAlarms;
  }
  // Accuracy = hits / (hits + misses + false alarms): ignoring correct "no"s keeps spamming from paying off.
  return { streams: out, accuracy: total ? good / total : 1 };
}

export function nextN(n, accuracy) {
  if (accuracy >= UP_AT) return Math.min(MAX_N, n + 1);
  if (accuracy < DOWN_BELOW) return Math.max(MIN_N, n - 1);
  return n;
}

const HISTORY_KEY = 'games_nback_history';
export function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
}
export function saveHistory(list) {
  const trimmed = list.slice(-60);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  return trimmed;
}
