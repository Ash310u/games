import { shuffle } from '../kit/index.js';

export const SIZES = [3, 4, 5, 6, 7];
export const COLS = 'ABCDEFG';
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const VARIANTS = {
  numbers: { label: 'numbers', short: '1 → N²', blurb: 'Find 1, 2, 3 … in order.' },
  letters: { label: 'letters', short: 'A → Y', blurb: 'Find A, B, C … in order (up to 5×5).', maxSize: 5 },
  reverse: { label: 'reverse', short: 'N² → 1', blurb: 'Count down from the largest number to 1.' },
  gorbov: { label: 'gorbov', short: 'red / white', blurb: 'Alternate: white ascending, red descending.' },
};
export const VARIANT_IDS = Object.keys(VARIANTS);

export const maxSizeFor = (variant) => VARIANTS[variant].maxSize ?? 7;
export const clampSize = (size, variant) => Math.min(size, maxSizeFor(variant));
export const cfgKey = ({ size, variant, noHighlight }) => `${variant}-${size}${noHighlight ? '-nh' : ''}`;
export const cfgLabel = ({ size, variant, noHighlight }) =>
  `${size}×${size} · ${VARIANTS[variant].label}${noHighlight ? ' · no highlight' : ''}`;

/** The items to find, in the order they must be found: [{ label, tone }]. */
export function sequence(size, variant) {
  const n = size * size;
  const range = Array.from({ length: n }, (_, i) => i + 1);
  if (variant === 'letters') return range.map((i) => ({ label: LETTERS[i - 1], tone: null }));
  if (variant === 'reverse') return range.reverse().map((i) => ({ label: String(i), tone: null }));
  if (variant === 'gorbov') {
    // Classic Gorbov: black (shown white here) 1 → B and red R → 1, alternating.
    const black = Math.ceil(n / 2), red = Math.floor(n / 2);
    const out = [];
    for (let k = 1; k <= black; k++) {
      out.push({ label: String(k), tone: 'black' });
      if (k <= red) out.push({ label: String(red - k + 1), tone: 'red' });
    }
    return out;
  }
  return range.map((i) => ({ label: String(i), tone: null }));
}

/** A scrambled table: cells[cellIndex] = item, order[step] = cellIndex holding that step's item. */
export function buildRound(size, variant) {
  const items = sequence(size, variant);
  const slots = shuffle(items.map((_, i) => i));
  const cells = new Array(items.length);
  const order = new Array(items.length);
  items.forEach((item, step) => { cells[slots[step]] = item; order[step] = slots[step]; });
  return { size, variant, cells, order, items };
}

export const coordOf = (idx, size) => `${COLS[idx % size]}${Math.floor(idx / size) + 1}`;
export const cellAt = (col, row, size) => (row - 1) * size + col;

/* recent times per config, newest last */
const HIST_KEY = 'schulte-table_history';
const HIST_MAX = 12;
export function loadHistory(key) {
  try { return JSON.parse(localStorage.getItem(HIST_KEY) || '{}')[key] ?? []; } catch { return []; }
}
export function pushHistory(key, entry) {
  let all = {};
  try { all = JSON.parse(localStorage.getItem(HIST_KEY) || '{}'); } catch { /* reset */ }
  all[key] = [...(all[key] ?? []), entry].slice(-HIST_MAX);
  localStorage.setItem(HIST_KEY, JSON.stringify(all));
  return all[key];
}

const SET_KEY = 'schulte-table_settings';
export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SET_KEY) || 'null');
    if (s && SIZES.includes(s.size) && VARIANTS[s.variant]) {
      return { size: clampSize(s.size, s.variant), variant: s.variant, noHighlight: !!s.noHighlight };
    }
  } catch { /* defaults */ }
  return { size: 5, variant: 'numbers', noHighlight: false };
}
export const saveSettings = (s) => localStorage.setItem(SET_KEY, JSON.stringify(s));

export const fmtTime = (sec) => (sec < 60 ? `${sec.toFixed(2)}s` : `${Math.floor(sec / 60)}:${(sec % 60).toFixed(1).padStart(4, '0')}`);
