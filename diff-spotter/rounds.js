// Difficulty curve and puzzle generation.
import { SNIPPETS } from './snippets.js';
import { candidates, charDiff } from './mutate.js';

export const LIVES = 3;

/** Seconds per round: 15s at round 1 down to 6s by round 16. */
export const timeFor = (round) => Math.max(6, Math.round((15 - (round - 1) * 0.6) * 10) / 10);

/** Allowed snippet length [min, max] lines: longer snippets as rounds go on. */
export function linesFor(round) {
  const max = Math.min(12, 7 + Math.floor((round - 1) / 2));
  const min = round >= 12 ? 9 : round >= 6 ? 7 : 5;
  return [min, max];
}

/** Relative weight of each mutation tier (1 obvious → 3 single-char). */
export function tierWeights(round) {
  if (round <= 3) return { 1: 3, 2: 2, 3: 0.3 };
  if (round <= 7) return { 1: 1.2, 2: 3, 3: 1 };
  if (round <= 12) return { 1: 0.5, 2: 2, 3: 2.5 };
  return { 1: 0.2, 2: 1.5, 3: 4 };
}

const weighted = (items, weightOf) => {
  const total = items.reduce((s, x) => s + weightOf(x), 0);
  let r = Math.random() * total;
  for (const x of items) { r -= weightOf(x); if (r <= 0) return x; }
  return items[items.length - 1];
};

/** Pick a snippet in the round's length range, avoiding recently used ones. */
function pickSnippet(round, recent) {
  const [min, max] = linesFor(round);
  const fits = SNIPPETS.filter((s) => s.lines.length >= min && s.lines.length <= max);
  const pool = fits.length ? fits : SNIPPETS;
  const fresh = pool.filter((s) => !recent.includes(s.file));
  const list = fresh.length ? fresh : pool;
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Build one puzzle: { file, lang, left, right, line, label, tier, diff }.
 * Picks a mutation type by tier weight (then uniformly among its rules), then
 * a random concrete mutation of that type. Avoids repeating the last label.
 */
export function makePuzzle(round, recent = [], lastLabel = null) {
  const snippet = pickSnippet(round, recent);
  const all = candidates(snippet);
  const weights = tierWeights(round);
  const byLabel = new Map();
  all.forEach((c) => {
    if (!byLabel.has(c.rule.label)) byLabel.set(c.rule.label, []);
    byLabel.get(c.rule.label).push(c);
  });
  let labels = [...byLabel.keys()];
  if (labels.length > 1) labels = labels.filter((l) => l !== lastLabel);
  const label = weighted(labels, (l) => weights[byLabel.get(l)[0].rule.tier] || 0.05);
  const opts = byLabel.get(label);
  const pick = opts[Math.floor(Math.random() * opts.length)];
  const left = snippet.lines;
  const right = left.map((l, i) => (i === pick.line ? pick.text : l));
  return {
    file: snippet.file, lang: snippet.lang, left, right,
    line: pick.line, label, tier: pick.rule.tier, diff: charDiff(left[pick.line], pick.text),
  };
}

/** Points for a correct answer. */
export function pointsFor(tier, streak, secsLeft) {
  return 50 + tier * 25 + Math.min(streak, 10) * 10 + Math.round(secsLeft * 8);
}
