import { rand } from '../kit/index.js';

export const MAX_LIVES = 3;

/** Grid side length for a round: 3×3 (1–4), 4×4 (5–8), 5×5 (9–12), 6×6, 7×7, 8×8, then 9×9 from round 21. */
export function sizeFor(round) {
  if (round <= 4) return 3;
  if (round <= 8) return 4;
  if (round <= 12) return 5;
  if (round <= 15) return 6;
  if (round <= 18) return 7;
  if (round <= 20) return 8;
  return 9;
}

export const lengthFor = (round) => round + 2;

/** Milliseconds each light stays on; speeds up gently to a floor. */
export const speedFor = (round) => Math.max(260, 550 - (round - 1) * 16);

/** Random sequence where consecutive steps never repeat the same tile. */
export function makeSequence(len, tiles) {
  const seq = [];
  for (let i = 0; i < len; i++) {
    let t = rand(tiles);
    while (i > 0 && t === seq[i - 1]) t = rand(tiles);
    seq.push(t);
  }
  return seq;
}

/** Direct key → tile maps for the small grids; bigger grids use the cursor. */
export const KEYMAPS = {
  3: 'qweasdzxc'.split(''),
  4: '1234qwerasdfzxcv'.split(''),
};

export const usesCursor = (size) => !KEYMAPS[size];
