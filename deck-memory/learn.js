import { pick } from '../kit/index.js';
import { DECK, RANK_NAME, SUIT_NAME, SUIT_GLYPH, isCourt, isRed, rankFromKey, rankLabel, suitFromKey } from './cards.js';

// Quiz question types for "Learn the deck". Each has a prompt, the answer keys shown as chips,
// and parse(key) → answer value (or null when the key doesn't apply).
const SUIT_CHIPS = ['S', 'H', 'D', 'C'].map((s) => ({ key: s, label: `${SUIT_GLYPH[s]} ${SUIT_NAME[s]}` }));

export const TYPES = {
  suit: {
    prompt: 'Which suit is this?',
    chips: SUIT_CHIPS,
    parse: suitFromKey,
    answer: (id) => id[1],
    fact: (id) => `${SUIT_GLYPH[id[1]]} ${SUIT_NAME[id[1]]}`,
  },
  colour: {
    prompt: 'Is this suit red or black?',
    glyphOnly: true, // shows just the suit symbol in neutral ink
    chips: [{ key: 'R', label: 'red' }, { key: 'B', label: 'black' }],
    parse: (k) => ({ r: 'R', b: 'B' })[k.toLowerCase()] ?? null,
    answer: (id) => (isRed(id) ? 'R' : 'B'),
    fact: (id) => `${SUIT_NAME[id[1]]} are ${isRed(id) ? 'red' : 'black'}`,
  },
  rank: {
    prompt: 'What rank?',
    chips: [{ key: 'A', label: 'ace' }, { key: '2–9', label: 'number' }, { key: 'T/0', label: 'ten' }, { key: 'J Q K', label: 'court' }],
    parse: rankFromKey,
    answer: (id) => id[0],
    fact: (id) => RANK_NAME[id[0]],
  },
  court: {
    prompt: 'Is it a court card (J, Q, K)?',
    chips: [{ key: 'Y', label: 'yes' }, { key: 'N', label: 'no' }],
    parse: (k) => ({ y: 'Y', n: 'N' })[k.toLowerCase()] ?? null,
    answer: (id) => (isCourt(id) ? 'Y' : 'N'),
    fact: (id) => (isCourt(id) ? `${RANK_NAME[id[0]]}: a court card` : `${rankLabel(id[0])} is not a court card (12 courts per deck)`),
  },
  name: {
    prompt: 'Name this card',
    chips: null,
    card: true, // answered with the two-key card input
    answer: (id) => id,
    fact: (id) => `${RANK_NAME[id[0]]} of ${SUIT_NAME[id[1]]}`,
  },
};

export const ROUND_LEN = 20;
export const MISS_PENALTY = 3000;

/** A round mixes every type, never the same card twice in a row; later questions lean on naming. */
export function makeQuiz() {
  const order = ['suit', 'colour', 'rank', 'court', 'name'];
  const out = [];
  let last = null;
  for (let i = 0; i < ROUND_LEN; i++) {
    const type = i < 10 ? order[i % order.length] : pick(i < 15 ? order : ['name', 'name', 'suit', 'rank', 'court']);
    let id = pick(DECK);
    while (id === last || (type === 'court' && Math.random() < 0.4 && !isCourt(id))) id = pick(DECK);
    last = id;
    out.push({ type, id });
  }
  return out;
}
