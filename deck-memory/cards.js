// Deck data and helpers. A card id is rank + suit, e.g. 'QD' (queen of diamonds), 'TS' (ten of spades).

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'];
export const SUITS = ['S', 'H', 'D', 'C'];
export const DECK = SUITS.flatMap((s) => RANKS.map((r) => r + s));

export const SUIT_NAME = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
export const SUIT_GLYPH = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_NAME = {
  A: 'Ace', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven',
  8: 'Eight', 9: 'Nine', T: 'Ten', J: 'Jack', Q: 'Queen', K: 'King',
};

export const rankOf = (id) => id[0];
export const suitOf = (id) => id[1];
export const isRedSuit = (s) => s === 'H' || s === 'D';
export const isRed = (id) => isRedSuit(id[1]);
export const isCourt = (id) => 'JQK'.includes(id[0]);
export const rankLabel = (r) => (r === 'T' ? '10' : r);
export const cardLabel = (id) => rankLabel(id[0]) + SUIT_GLYPH[id[1]];
export const cardName = (id) => `${RANK_NAME[id[0]]} of ${SUIT_NAME[id[1]]}`;

export const fmtTime = (ms) => (ms == null ? '–' : `${(ms / 1000).toFixed(1)}s`);

/** Keyboard key → rank ('T' for 10; both T and 0 work). */
export function rankFromKey(key) {
  const k = key.toUpperCase();
  if (k === '0') return 'T';
  return RANKS.includes(k) ? k : null;
}
/** Keyboard key → suit. */
export function suitFromKey(key) {
  const k = key.toUpperCase();
  return SUITS.includes(k) ? k : null;
}

// Pip positions for number cards on a 250×350 face: [x, y]; pips below the middle are drawn upside down.
const L = 86, C = 125, R = 164;
const T = 74, B = 276, M = 175;
const Q1 = 141, Q3 = 209; // 4-row layout
export const PIPS = {
  2: [[C, T], [C, B]],
  3: [[C, T], [C, M], [C, B]],
  4: [[L, T], [R, T], [L, B], [R, B]],
  5: [[L, T], [R, T], [C, M], [L, B], [R, B]],
  6: [[L, T], [R, T], [L, M], [R, M], [L, B], [R, B]],
  7: [[L, T], [R, T], [C, 124], [L, M], [R, M], [L, B], [R, B]],
  8: [[L, T], [R, T], [C, 124], [L, M], [R, M], [C, 226], [L, B], [R, B]],
  9: [[L, T], [R, T], [L, Q1], [R, Q1], [C, M], [L, Q3], [R, Q3], [L, B], [R, B]],
  T: [[L, T], [R, T], [C, 108], [L, Q1], [R, Q1], [L, Q3], [R, Q3], [C, 242], [L, B], [R, B]],
};

// Suit outlines in a 100×100 box.
export const SUIT_PATH = {
  H: 'M50 92C22 68 4 50 4 30 4 15 15 5 28 5c10 0 18 6 22 15C54 11 62 5 72 5c13 0 24 10 24 25 0 20-18 38-46 62Z',
  D: 'M50 3 87 50 50 97 13 50Z',
  S: 'M50 3C40 22 6 40 6 62c0 14 11 22 23 22 8 0 14-4 18-10-1 10-5 17-13 22h32c-8-5-12-12-13-22 4 6 10 10 18 10 12 0 23-8 23-22C94 40 60 22 50 3Z',
  // Clubs: three circles plus a stem (see SuitMark), the stem is this path.
  C: 'M45 56C45 76 41 88 32 96h36c-9-8-13-20-13-40Z',
};
export const CLUB_CIRCLES = [[50, 27, 20], [28, 60, 20], [72, 60, 20], [50, 52, 10]];
