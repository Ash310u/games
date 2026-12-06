// Sequence puzzle generators. Pure module (no React) so it can be checked from node.
// Each generator returns { terms, answer, explanation }; terms/answer are integers
// or uppercase letters. makePuzzle() validates against a set of "obvious" rules
// and regenerates if any of them would predict a different answer.

const ri = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const toLetter = (i) => LET[((i % 26) + 26) % 26];
const signed = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`);
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const digitSum = (n) => String(Math.abs(n)).split('').reduce((s, d) => s + Number(d), 0);

/** Build n+1 values from f(i); first n are shown, last is the answer. */
function series(n, f) {
  const all = Array.from({ length: n + 1 }, (_, i) => f(i));
  return { terms: all.slice(0, n), answer: all[n] };
}

/** Same, but each value comes from the previous ones. */
function recur(n, seed, next) {
  const all = [...seed];
  while (all.length < n + 1) all.push(next(all, all.length));
  return { terms: all.slice(0, n), answer: all[n] };
}

export const GENERATORS = [
  // ---------- tier 1 ----------
  { id: 'add', tier: 1, make() {
    const a = ri(1, 20), d = ri(2, 9);
    return { ...series(5, (i) => a + i * d), explanation: `each term = previous + ${d}` };
  } },
  { id: 'subtract', tier: 1, make() {
    const d = ri(2, 9), a = ri(5 * d + 5, 99);
    return { ...series(5, (i) => a - i * d), explanation: `each term = previous − ${d}` };
  } },
  { id: 'double-triple', tier: 1, make() {
    const r = pickOne([2, 2, 3]), a = ri(1, r === 2 ? 6 : 3);
    return { ...series(r === 2 ? 5 : 4, (i) => a * r ** i), explanation: `each term = previous × ${r}` };
  } },
  { id: 'count-by', tier: 1, make() {
    const k = pickOne([3, 4, 5, 6, 7, 8, 9, 11, 12, 15, 25]);
    const s = ri(1, 3);
    return { ...series(5, (i) => (s + i) * k), explanation: `counting by ${k}s` };
  } },
  { id: 'alphabet-step', tier: 1, make() {
    const k = ri(1, 3), a = ri(0, 25 - 5 * k);
    return { ...series(5, (i) => toLetter(a + i * k)), explanation: k === 1 ? 'next letter of the alphabet' : `skip forward ${k} letters each time` };
  } },

  // ---------- tier 2 ----------
  { id: 'growing-diff', tier: 2, make() {
    const a = ri(1, 12), d = ri(1, 4), g = ri(1, 3);
    const diffs = Array.from({ length: 5 }, (_, i) => d + i * g);
    return { ...recur(5, [a], (v, i) => v[i - 1] + diffs[i - 1]),
      explanation: `the gap grows by ${g}: +${diffs.slice(0, 4).join(', +')} → +${diffs[4]}` };
  } },
  { id: 'squares', tier: 2, make() {
    const s = ri(1, 6);
    return { ...series(5, (i) => (s + i) ** 2), explanation: `square numbers: ${s}², ${s + 1}², ${s + 2}² … ${s + 5}²` };
  } },
  { id: 'cubes', tier: 2, make() {
    const s = ri(1, 3);
    return { ...series(5, (i) => (s + i) ** 3), explanation: `cube numbers: ${s}³, ${s + 1}³ … ${s + 5}³` };
  } },
  { id: 'alternate-ops', tier: 2, make() {
    const a = ri(1, 5), r = pickOne([2, 3]), c = ri(1, 6), mulFirst = Math.random() < 0.5;
    const step = (x, i) => ((i % 2 === 0) === mulFirst ? x * r : x + c);
    const ops = mulFirst ? `× ${r}, then + ${c}` : `+ ${c}, then × ${r}`;
    return { ...recur(6, [a], (v, i) => step(v[i - 1], i - 1)), explanation: `alternate ${ops}` };
  } },
  { id: 'fibonacci', tier: 2, make() {
    const a = ri(1, 6), b = ri(1, 8);
    return { ...recur(6, [a, b], (v, i) => v[i - 1] + v[i - 2]), explanation: 'each term = sum of the previous two' };
  } },
  { id: 'times-plus', tier: 2, make() {
    const r = pickOne([2, 2, 3]), c = pickOne([-1, 1, 2, 3]), a = ri(r === 2 ? 2 : 1, 5);
    return { ...recur(5, [a], (v, i) => v[i - 1] * r + c), explanation: `each term = previous × ${r} ${signed(c)}` };
  } },
  { id: 'letter-growing', tier: 2, make() {
    const a = ri(0, 4), d = ri(1, 2);
    const { terms, answer } = recur(5, [a], (v, i) => v[i - 1] + d + (i - 1));
    return { terms: terms.map(toLetter), answer: toLetter(answer), explanation: `letter gaps grow: +${d}, +${d + 1}, +${d + 2} …` };
  } },
  { id: 'triangular', tier: 2, make() {
    const s = ri(1, 4);
    return { ...series(5, (i) => ((s + i) * (s + i + 1)) / 2), explanation: `triangular numbers: add ${s + 1}, then ${s + 2}, then ${s + 3} …` };
  } },

  // ---------- tier 3 ----------
  { id: 'second-order', tier: 3, make() {
    // differences themselves grow by a growing amount (cubic sequence)
    const a = ri(1, 9), d = ri(1, 4), dd = ri(1, 3), ddd = ri(1, 2);
    const gaps = Array.from({ length: 6 }, (_, i) => d + i * dd + (i * (i - 1) / 2) * ddd);
    return { ...recur(6, [a], (v, i) => v[i - 1] + gaps[i - 1]),
      explanation: `gaps are ${gaps.join(', ')} (they grow by ${dd}, ${dd + ddd}, ${dd + 2 * ddd} …)` };
  } },
  { id: 'primes', tier: 3, make() {
    const s = ri(0, 8);
    return { ...series(5, (i) => PRIMES[s + i]), explanation: 'prime numbers in order' };
  } },
  { id: 'interleaved', tier: 3, make() {
    const a = ri(1, 9), d1 = ri(2, 6), b = ri(20, 50), d2 = -ri(1, 5);
    const f = (i) => (i % 2 === 0 ? a + (i / 2) * d1 : b + ((i - 1) / 2) * d2);
    return { ...series(6, f), explanation: `two sequences interleaved: ${signed(d1)} on odd spots, ${signed(d2)} on even spots` };
  } },
  { id: 'square-pm-n', tier: 3, make() {
    const sgn = pickOne([1, -1]), s = ri(1, 4);
    const f = (i) => (s + i) ** 2 + sgn * (s + i);
    return { ...series(5, f), explanation: `n² ${sgn > 0 ? '+' : '−'} n for n = ${s}, ${s + 1}, ${s + 2} …` };
  } },
  { id: 'square-plus-c', tier: 3, make() {
    const c = pickOne([-2, -1, 1, 2, 3, 5]), s = ri(1, 4);
    return { ...series(5, (i) => (s + i) ** 2 + c), explanation: `n² ${signed(c)} for n = ${s}, ${s + 1}, ${s + 2} …` };
  } },
  { id: 'alternating-signs', tier: 3, make() {
    if (Math.random() < 0.5) {
      const a = ri(1, 3);
      return { ...series(5, (i) => a * (-2) ** i), explanation: 'each term = previous × −2' };
    }
    const a = ri(1, 6), d = ri(2, 5);
    return { ...series(6, (i) => (i % 2 ? -1 : 1) * (a + i * d)), explanation: `size grows by ${d}, sign flips every step` };
  } },
  { id: 'digit-sum', tier: 3, make() {
    const a = ri(11, 49);
    return { ...recur(5, [a], (v, i) => v[i - 1] + digitSum(v[i - 1])), explanation: 'each term = previous + the sum of its digits' };
  } },
  { id: 'letter-wrap', tier: 3, make() {
    const k = ri(3, 7), a = ri(26 - 3 * k, 25);
    return { ...series(5, (i) => toLetter(a + i * k)), explanation: `skip forward ${k} letters, wrapping Z → A` };
  } },
];

// ---------- validation ----------

const isLetters = (terms) => typeof terms[0] === 'string';
const diffs = (a) => a.slice(1).map((x, i) => x - a[i]);
const allEqual = (a) => a.length > 0 && a.every((x) => x === a[0]);

/**
 * Predictions from simple rules that fit every shown term (with enough terms to
 * be convincing). A fair puzzle never has one of these disagree with its answer.
 */
export function simplePredictions(terms) {
  const out = [];
  if (isLetters(terms)) {
    const idx = terms.map((t) => LET.indexOf(t));
    const d = diffs(idx).map((x) => ((x % 26) + 26) % 26);
    if (allEqual(d)) out.push(['letter-step', toLetter(idx.at(-1) + d[0])]);
    const d2 = diffs(d);
    if (d2.length >= 2 && allEqual(d2)) out.push(['letter-2nd', toLetter(idx.at(-1) + d.at(-1) + d2[0])]);
    return out;
  }
  const t = terms, n = t.length, last = t[n - 1];
  const d1 = diffs(t), d2 = diffs(d1), d3 = diffs(d2);
  if (allEqual(d1)) out.push(['arith', last + d1[0]]);
  if (d2.length >= 2 && allEqual(d2)) out.push(['2nd-diff', last + d1.at(-1) + d2[0]]);
  if (d3.length >= 2 && allEqual(d3)) out.push(['3rd-diff', last + d1.at(-1) + d2.at(-1) + d3[0]]);
  if (t.every((x) => x !== 0)) {
    const ok = t.slice(2).every((x, i) => x * t[i] === t[i + 1] * t[i + 1]);
    if (ok) {
      const nxt = (last * last) / t[n - 2];
      if (Number.isInteger(nxt)) out.push(['geom', nxt]);
    }
  }
  if (n >= 4 && t.slice(2).every((x, i) => x === t[i] + t[i + 1])) out.push(['fib', t[n - 1] + t[n - 2]]);
  // x -> r*x + c, solved from the first three terms
  if (n >= 4 && t[1] !== t[0]) {
    const r = (t[2] - t[1]) / (t[1] - t[0]);
    const c = t[1] - r * t[0];
    if (Number.isInteger(r) && t.slice(1).every((x, i) => x === r * t[i] + c)) out.push(['linear-rec', r * last + c]);
  }
  // two interleaved arithmetic sequences; the one the answer belongs to needs 3+ terms
  const same = t.filter((_, i) => (i % 2) === (n % 2));
  const other = t.filter((_, i) => (i % 2) !== (n % 2));
  if (same.length >= 3 && other.length >= 3 && allEqual(diffs(same)) && allEqual(diffs(other))) {
    out.push(['interleave', same.at(-1) + diffs(same)[0]]);
  }
  return out;
}

/** Returns a problem string, or null if the puzzle is fair. */
export function checkPuzzle(p) {
  const { terms, answer } = p;
  if (terms.length < 4) return 'too few terms';
  if (isLetters(terms)) {
    if (!terms.every((x) => /^[A-Z]$/.test(x)) || !/^[A-Z]$/.test(answer)) return 'bad letter';
  } else {
    if (![...terms, answer].every(Number.isInteger)) return 'non-integer';
    if (Math.abs(answer) > 9999) return 'answer too large';
  }
  const bad = simplePredictions(terms).find(([, v]) => v !== answer);
  return bad ? `ambiguous: ${bad[0]} predicts ${bad[1]}` : null;
}

/** Pick a tier for a level: easy at first, mixing in harder tiers as it rises. */
export function tierFor(level) {
  const r = Math.random();
  if (level <= 2) return 1;
  if (level <= 4) return r < 0.55 ? 1 : 2;
  if (level <= 6) return r < 0.2 ? 1 : r < 0.8 ? 2 : 3;
  if (level <= 8) return r < 0.5 ? 2 : 3;
  return r < 0.25 ? 2 : 3;
}

/** Make a validated puzzle of the given tier, avoiding the last generator used. */
export function makePuzzle(tier, avoidId) {
  const pool = GENERATORS.filter((g) => g.tier === tier && g.id !== avoidId);
  for (let tries = 0; tries < 50; tries++) {
    const g = pickOne(pool);
    const p = g.make();
    if (!checkPuzzle(p)) return { ...p, answer: String(p.answer), id: g.id, tier, letters: isLetters(p.terms) };
  }
  const p = GENERATORS[0].make();
  return { ...p, answer: String(p.answer), id: 'add', tier, letters: false };
}
