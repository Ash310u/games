// Sanity check for the mutation engine: node diff-spotter/verify-mutations.mjs
// Every candidate must change exactly one line, never produce an identical line,
// and every snippet must offer mutations in each tier.
import { SNIPPETS } from './snippets.js';
import { candidates } from './mutate.js';
import { makePuzzle, linesFor } from './rounds.js';

let fails = 0;
const fail = (msg) => { fails++; console.log('FAIL', msg); };
const perLabel = {};
const files = new Set();

for (const s of SNIPPETS) {
  if (files.has(s.file)) fail(`duplicate file ${s.file}`);
  files.add(s.file);
  if (s.lines.length < 5 || s.lines.length > 12) fail(`${s.file}: ${s.lines.length} lines`);
  s.lines.forEach((l, i) => { if (l.length > 56) fail(`${s.file}:${i + 1} is ${l.length} chars`); });
  const cands = candidates(s);
  const tiers = new Set(cands.map((c) => c.rule.tier));
  [1, 2, 3].forEach((t) => { if (!tiers.has(t)) console.log(`note ${s.file}: no tier ${t} mutations`); });
  for (const c of cands) {
    const right = s.lines.map((l, i) => (i === c.line ? c.text : l));
    const diffs = right.filter((l, i) => l !== s.lines[i]).length;
    if (diffs !== 1) fail(`${s.file}: ${c.rule.id} changed ${diffs} lines`);
    if (c.text.length > 60) fail(`${s.file}: ${c.rule.id} made a ${c.text.length}-char line`);
    perLabel[c.rule.label] = (perLabel[c.rule.label] || 0) + 1;
  }
  console.log(`${s.file.padEnd(14)} ${String(s.lines.length).padStart(2)} lines  ${String(cands.length).padStart(4)} mutations  tiers ${[...tiers].sort().join('')}`);
}

// Simulate many games' worth of puzzles.
for (let round = 1; round <= 30; round++) {
  const [min, max] = linesFor(round);
  const fit = SNIPPETS.filter((s) => s.lines.length >= min && s.lines.length <= max).length;
  if (fit < 3) fail(`round ${round}: only ${fit} snippets in ${min}-${max}`);
  for (let k = 0; k < 200; k++) {
    const p = makePuzzle(round);
    const diffs = p.right.filter((l, i) => l !== p.left[i]).length;
    if (diffs !== 1 || p.left[p.line] === p.right[p.line]) fail(`puzzle round ${round} differs in ${diffs} lines`);
  }
}

console.log('\nmutations by type:', perLabel);
console.log(fails ? `\n${fails} failures` : '\nall good: every pair differs in exactly one line');
process.exit(fails ? 1 : 0);
