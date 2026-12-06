import { shuffle, pick } from '../kit/index.js';
import { WORDS } from './words.js';

const ABC = 'abcdefghijklmnopqrstuvwxyz'.split('');

export const WORDS_PER_ROUND = 5;
export const LIVES = 3;
export const HINT_COST = 30;

/** Seconds per word: 20s, shrinking 2s a round, floor of 8s. */
export const timeFor = (round) => Math.max(8, 20 - (round - 1) * 2);

/** Share of the round's key revealed up front: 100% → 30%. */
export const revealFor = (round) => Math.max(0.3, 1 - (round - 1) * 0.175);

/** Longer words as the rounds go on. */
function lengthsFor(round) {
  const min = Math.min(4 + Math.floor((round - 1) / 2), 6);
  const max = Math.min(5 + (round - 1), 8);
  return [min, max];
}

/** Random derangement: a permutation of a–z where no letter maps to itself. */
export function makeKey() {
  for (;;) {
    const out = shuffle(ABC);
    if (out.every((c, i) => c !== ABC[i])) {
      const key = {}, inv = {};
      ABC.forEach((p, i) => { key[p] = out[i]; inv[out[i]] = p; });
      return { key, inv };
    }
  }
}

export const encrypt = (word, key) => word.split('').map((ch) => key[ch]).join('');

/** Five distinct words for a round, shortest first so the key builds up. */
export function pickRoundWords(round) {
  const [min, max] = lengthsFor(round);
  const pool = WORDS.filter((w) => w.length >= min && w.length <= max);
  const chosen = new Set();
  while (chosen.size < WORDS_PER_ROUND) chosen.add(pick(pool));
  return [...chosen].sort((a, b) => a.length - b.length);
}

/** Score for a cracked word. */
export const pointsFor = (word, round, secondsLeft) =>
  Math.round(word.length * 10 * (1 + (round - 1) * 0.25)) + Math.ceil(secondsLeft) * 5;
