import { NAMES, tileOk } from './colors.js';
import { pick, rand } from '../kit/index.js';

export const ROUND = 60;
// Twist thresholds (seconds elapsed): 1 = rule flips, 2 = tiles + placement, 3 = rush scoring.
export const PHASES = [0, 15, 30, 45];
export const phaseAt = (elapsed) => (elapsed >= 45 ? 3 : elapsed >= 30 ? 2 : elapsed >= 15 ? 1 : 0);

export const PHASE_NEWS = [
  null,
  { title: 'Rule flips!', text: 'Watch the pill. Sometimes you type the WORD.' },
  { title: 'Distractors!', text: 'Coloured tiles and moving words. Ignore the tile.' },
  { title: 'Rush!', text: 'Double points, and speed counts more.' },
];

let nextId = 1;

/** Next prompt for the current phase; avoids repeating the previous word/ink. */
export function makePrompt(phase, prev) {
  const word = pick(NAMES.filter((n) => n !== prev?.word));
  const congruent = Math.random() < (phase === 0 ? 0.2 : 0.12);
  const ink = congruent ? word : pick(NAMES.filter((n) => n !== word && n !== prev?.ink));
  const rule = phase >= 1 && Math.random() < 0.4 ? 'word' : 'ink';

  let tile = null, x = 0, y = 0, rot = 0;
  if (phase >= 2) {
    if (Math.random() < 0.65) {
      // Prefer a tile that matches neither the word nor the ink: a true third distractor.
      const opts = NAMES.filter((n) => tileOk(n, ink) && n !== word);
      tile = opts.length ? pick(opts) : null;
    }
    x = (Math.random() * 2 - 1) * 170;
    y = (Math.random() * 2 - 1) * 34;
    rot = (Math.random() * 2 - 1) * (phase >= 3 ? 14 : 9);
  }
  return { id: nextId++, word, ink, rule, tile, x: Math.round(x), y: Math.round(y), rot: Math.round(rot), spin: rand(2) };
}

export const answerOf = (p) => (p.rule === 'ink' ? p.ink : p.word);

/** Points for a correct answer: base + speed bonus, scaled by streak and rush. */
export function pointsFor(rt, streak, phase) {
  const window = phase >= 3 ? 2.2 : 3;          // rush: shorter window for the speed bonus
  const speed = Math.max(0, Math.min(1, (window - rt) / (window - 0.5)));
  const mult = 1 + Math.min(streak, 10) * 0.1;
  return Math.round((50 + speed * 100) * mult * (phase >= 3 ? 2 : 1));
}
