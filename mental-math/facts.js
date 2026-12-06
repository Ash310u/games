// Problem sets, fact generation and the slow-fact bias. Pure module (no React).
const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

export const ALL_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const PERCENTS = [10, 15, 20, 25, 50, 75];
const PCT_BASES = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 240, 300, 360, 400, 500, 600, 800, 1000];

const fact = (set, key, q, a) => ({ set, key, q, a });

/** Problem text uses × ÷ − so it reads like maths, not code. */
function addSub() {
  const a = rnd(10, 99);
  const b = rnd(10, 99);
  if (Math.random() < 0.5) return fact('add', `${a}+${b}`, `${a} + ${b}`, a + b);
  // Mostly non-negative results; now and then a negative one to use the minus key.
  const [x, y] = Math.random() < 0.8 ? [Math.max(a, b), Math.min(a, b)] : [Math.min(a, b), Math.max(a, b)];
  return fact('add', `${x}-${y}`, `${x} − ${y}`, x - y);
}

function timesFacts(tables) {
  const out = [];
  for (const t of tables) {
    for (let n = 2; n <= 12; n++) {
      const [lo, hi] = t < n ? [t, n] : [n, t];
      const key = `${lo}×${hi}`;
      if (!out.some((f) => f.key === key)) out.push(fact('times', key, `${t} × ${n}`, t * n));
    }
  }
  return out;
}

function divFacts(tables) {
  const out = [];
  for (const t of tables) {
    for (let n = 2; n <= 12; n++) {
      const key = `${t * n}÷${t}`;
      if (!out.some((f) => f.key === key)) out.push(fact('div', key, `${t * n} ÷ ${t}`, n));
    }
  }
  return out;
}

const SQUARES = Array.from({ length: 30 }, (_, i) => fact('sq', `${i + 1}²`, `${i + 1}²`, (i + 1) ** 2));
const POWERS = Array.from({ length: 17 }, (_, i) => fact('pow', `2^${i}`, `2^${i}`, 2 ** i));
const PCTS = PERCENTS.flatMap((p) => PCT_BASES
  .filter((b) => (b * p) % 100 === 0)
  .map((b) => fact('pct', `${p}%·${b}`, `${p}% of ${b}`, (b * p) / 100)));

/** The sets, in start-screen order (key 1..7). */
export const SETS = [
  { id: 'add', name: 'Add / subtract', short: '+ −', sample: '47 + 38' },
  { id: 'times', name: 'Times tables', short: '×', sample: '7 × 8', tables: true },
  { id: 'div', name: 'Division', short: '÷', sample: '72 ÷ 9', tables: true },
  { id: 'sq', name: 'Squares', short: 'x²', sample: '17²' },
  { id: 'pow', name: 'Powers of two', short: '2ⁿ', sample: '2^10' },
  { id: 'pct', name: 'Percentages', short: '%', sample: '15% of 80' },
  { id: 'mix', name: 'Mixed', short: '∗', sample: 'all of it' },
];
export const SET_BY_ID = Object.fromEntries(SETS.map((s) => [s.id, s]));
const BASE_SETS = SETS.filter((s) => s.id !== 'mix').map((s) => s.id);

/** Every fact of an enumerable set, or null for add/sub (too many to list). */
function factsOf(set, tables) {
  switch (set) {
    case 'times': return timesFacts(tables);
    case 'div': return divFacts(tables);
    case 'sq': return SQUARES;
    case 'pow': return POWERS;
    case 'pct': return PCTS;
    default: return null;
  }
}

/** How much a fact deserves practice: slow, missed and unseen facts weigh more. */
export function needScore(s) {
  if (!s) return null;
  const avg = s.c ? s.t / s.c / 1000 : 6;
  const err = s.n ? s.w / s.n : 0;
  return Math.min(avg, 8) + err * 6 + (s.lw ? 3 : 0);
}
const weightOf = (s) => (s ? 0.4 + needScore(s) * 0.6 : 2.2);

function weightedPick(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * Next problem for a set. Biased toward facts that are slow or were missed,
 * never one of the last few asked. `stats` maps fact key → stored stats.
 */
export function nextFact(setId, { tables, stats, recent }) {
  const set = setId === 'mix' ? BASE_SETS[Math.floor(Math.random() * BASE_SETS.length)] : setId;
  const pool = factsOf(set, set === 'times' || set === 'div' ? tables : ALL_TABLES);
  if (pool) {
    const fresh = pool.filter((f) => !recent.includes(f.key));
    const list = fresh.length ? fresh : pool;
    const f = weightedPick(list, list.map((x) => weightOf(stats[x.key])));
    // Times facts are stored once (3×7 = 7×3) but asked either way round.
    if (set === 'times' && Math.random() < 0.5) {
      const [a, b] = f.q.split(' × ');
      return { ...f, q: `${b} × ${a}` };
    }
    return f;
  }
  // Add/sub: mostly fresh pairs, sometimes a stored slow or missed one comes back.
  const weak = Object.entries(stats)
    .filter(([k, s]) => s.s === set && !recent.includes(k) && needScore(s) > 3.5);
  if (weak.length && Math.random() < 0.3) {
    const [key, s] = weightedPick(weak, weak.map(([, x]) => needScore(x)));
    return fact(set, key, s.q, s.a);
  }
  let f;
  do f = addSub(); while (recent.includes(f.key));
  return f;
}

/** Display-friendly label for a fact in the "slow facts" list: 7×8, 15% of 80, 2^10. */
export const factLabel = (key, s) => (s.s === 'times' || s.s === 'div' ? key : s.q.replace(/ ([×÷+−]) /g, '$1'));
