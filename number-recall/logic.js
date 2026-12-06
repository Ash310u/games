// Pure helpers for Number Recall: modes, sequence generation, timing, history.

export const MODES = {
  fwd: { key: '1', label: 'digits', short: 'fwd', name: 'Digits forward', hint: 'Type them back in order.', allow: /^[0-9]$/ },
  bwd: { key: '2', label: 'backward', short: 'bwd', name: 'Digits backward', hint: 'Type them back in reverse.', allow: /^[0-9]$/ },
  letters: { key: '3', label: 'letters', short: 'abc', name: 'Letters', hint: 'Consonants only, so no words form.', allow: /^[a-z]$/i },
  mixed: { key: '4', label: 'mixed', short: 'a1', name: 'Mixed', hint: 'Digits and consonants together.', allow: /^[0-9a-z]$/i },
};
export const MODE_IDS = Object.keys(MODES);

export const PRESENT = {
  all: { label: 'all at once', note: '0.7s per item' },
  seq: { label: 'one at a time', note: '0.8s each' },
};

export const START_SPAN = 4;
export const MIN_SPAN = 2;
export const MAX_SPAN = 20;
export const MISSES_TO_DROP = 2;
export const MISSES_TO_END = 3;

export const ALL_MS_PER_ITEM = 700;
export const ALL_MIN_MS = 1500;
export const SEQ_STEP_MS = 800;
export const SEQ_ON_MS = 620;

const DIGITS = '0123456789';
const CONSONANTS = 'bcdfghjklmnpqrstvwxz';

function poolFor(mode) {
  if (mode === 'letters') return CONSONANTS;
  if (mode === 'mixed') return DIGITS + CONSONANTS;
  return DIGITS;
}

/** Random sequence of n items; no item repeats within the previous two. */
export function makeSequence(mode, n) {
  const pool = poolFor(mode);
  for (;;) {
    const out = [];
    while (out.length < n) {
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (out.slice(-2).includes(c)) continue;
      out.push(c);
    }
    // Mixed strings should actually mix both kinds.
    if (mode === 'mixed' && n >= 2) {
      const digits = out.filter((c) => DIGITS.includes(c)).length;
      if (digits === 0 || digits === n) continue;
    }
    return out;
  }
}

/** What the player must type: the sequence, or its reverse in backward mode. */
export const expectedFor = (mode, seq) => (mode === 'bwd' ? [...seq].reverse() : seq);

export const showDuration = (n) => Math.max(ALL_MIN_MS, n * ALL_MS_PER_ITEM);

/** Per-position comparison of typed vs expected: 'ok' | 'bad' | 'missing'. */
export function compare(expected, typed) {
  return expected.map((c, i) => (typed[i] === undefined ? 'missing' : typed[i] === c ? 'ok' : 'bad'));
}

// ---------- session history (max span per session) ----------
const HISTORY_KEY = 'number-recall-history';
const SETTINGS_KEY = 'number-recall-settings';
const HISTORY_LIMIT = 60;

export function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) ?? []; } catch { return []; }
}
export function pushHistory(entry) {
  const list = [...loadHistory(), entry].slice(-HISTORY_LIMIT);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  return list;
}

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) ?? {};
    return { mode: MODES[s.mode] ? s.mode : 'fwd', present: PRESENT[s.present] ? s.present : 'all' };
  } catch { return { mode: 'fwd', present: 'all' }; }
}
export function saveSettings(s) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); }
