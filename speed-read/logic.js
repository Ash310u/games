import PASSAGES from './passages.js';
import { shuffle } from '../kit/hooks.js';

export { PASSAGES };

export const PRESETS = [100, 200, 300, 500, 700];
export const MIN_WPM = 50;
export const MAX_WPM = 1200;
export const STEP_WPM = 25;
export const clampWpm = (w) => Math.max(MIN_WPM, Math.min(MAX_WPM, w));

export const STYLES = [
  { id: 'flash', key: 'f', name: 'Flash', desc: 'One word at a time at a fixed point' },
  { id: 'chunks', key: 'c', name: 'Chunks', desc: '2–4 words at a time' },
  { id: 'guided', key: 'g', name: 'Guided line', desc: 'Whole text, a highlight sweeps through it' },
  { id: 'ceiling', key: 'x', name: 'Ceiling finder', desc: 'Flash from 200 wpm, faster every 25 words' },
];

// Ceiling finder ramp.
export const CEIL_START = 200;
export const CEIL_STEP = 20;
export const CEIL_EVERY = 25;
export const ceilingWpm = (i) => CEIL_START + CEIL_STEP * Math.floor(i / CEIL_EVERY);

/** Split a passage into word tokens: { w, p (paragraph), end (last word of paragraph) }. */
export function tokenize(text, paraOffset = 0) {
  const out = [];
  text.trim().split(/\n\s*\n/).forEach((para, p) => {
    const ws = para.trim().split(/\s+/);
    ws.forEach((w, i) => out.push({ w, p: p + paraOffset, end: i === ws.length - 1 }));
  });
  return out;
}

/** Build the word list for a session. Ceiling mode chains passages so the ramp can climb high. */
export function buildSession(passage, style) {
  if (style !== 'ceiling') return { words: tokenize(passage.text), passages: [passage] };
  const rest = shuffle(PASSAGES.filter((p) => p.id !== passage.id)).slice(0, 5);
  const list = [passage, ...rest];
  const words = [];
  let para = 0;
  list.forEach((ps) => {
    const t = tokenize(ps.text, para);
    para = t[t.length - 1].p + 1;
    words.push(...t);
  });
  return { words, passages: list };
}

/** Index of the optimal recognition point (slightly left of centre), ignoring leading punctuation. */
export function orpIndex(word) {
  const lead = word.match(/^[^\p{L}\p{N}]*/u)[0].length;
  const core = word.slice(lead).replace(/[^\p{L}\p{N}]+$/u, '');
  const n = core.length;
  const k = n <= 1 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : n <= 13 ? 3 : 4;
  return Math.min(word.length - 1, lead + k);
}

/** Time multiplier for one word: long words and punctuation get a little longer. */
export function wordFactor(tok) {
  const { w } = tok;
  let f = 1;
  const len = w.replace(/[^\p{L}\p{N}]/gu, '').length;
  if (len >= 9) f += 0.25;
  if (len >= 13) f += 0.2;
  if (/[.!?…]["'”’)]*$/.test(w)) f += 0.8;
  else if (/[,;:—–]["'”’)]*$/.test(w)) f += 0.4;
  if (tok.end) f += 0.5;
  return f;
}

/** Group words into chunks of 2–4, breaking after punctuation. Returns [startIndex...] boundaries. */
export function buildChunks(words) {
  const starts = [];
  let i = 0;
  while (i < words.length) {
    starts.push(i);
    let n = 0, chars = 0;
    while (i < words.length) {
      const tok = words[i++];
      n++;
      chars += tok.w.length;
      if (tok.end || n >= 4) break; // never span paragraphs
      if (n >= 2 && (PUNCT.test(tok.w) || chars >= 16)) break;
    }
  }
  return starts;
}
const PUNCT = /[.!?,;:—…]["'”’)]*$/;

/** Chunk index containing word i (binary search over chunk starts). */
export function chunkOf(starts, i) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= i) lo = mid; else hi = mid - 1;
  }
  return lo;
}

// ---- practice log ----
const LOG_KEY = 'speed-read_log';
export const LOG_MAX = 8;

export function loadLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY)) || []; } catch { return []; }
}
export function addLog(entry) {
  const log = [entry, ...loadLog()].slice(0, LOG_MAX);
  localStorage.setItem(LOG_KEY, JSON.stringify(log));
  return log;
}
