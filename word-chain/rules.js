// Pure game rules: timing, validation and scoring.

export const START_TIME = 12;
export const MIN_TIME = 4;
export const PENALTY = 1.5;
const RARE = new Set(['q', 'x', 'z', 'j', 'k']);

/** Seconds allowed for the turn after `words` accepted words. */
export const turnTime = (words) => Math.max(MIN_TIME, START_TIME - words * 0.4);

export const lastLetter = (word) => word[word.length - 1];

/** Returns a reason string when the word is rejected, otherwise null. */
export function rejectReason(word, required, used, dict) {
  if (word[0] !== required) return `must start with ${required.toUpperCase()}`;
  if (word.length < 3) return 'too short';
  if (used.has(word)) return 'already used';
  if (!dict.has(word)) return 'not a word';
  return null;
}

/** Points for an accepted word plus labelled bonuses for the pop. */
export function scoreWord(word, streak) {
  const base = word.length * 10;
  const tags = [];
  let bonus = 0;
  if (word.length >= 7) {
    const b = 25 + (word.length - 7) * 10;
    bonus += b; tags.push(`long +${b}`);
  }
  const rare = [...word].filter((c) => RARE.has(c)).length;
  if (rare) {
    const b = rare * 15;
    bonus += b; tags.push(`rare +${b}`);
  }
  if (streak >= 2) {
    const b = Math.min(streak, 10) * 5;
    bonus += b; tags.push(`streak ×${streak} +${b}`);
  }
  return { points: base + bonus, tags };
}
