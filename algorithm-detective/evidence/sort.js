import { Tracer, makeRng, randInt, shuffleWith } from '../engine/tracer.js';
import { doublingRatio, growthClass, fmt } from '../engine/classify.js';
import { timingLab, memoryLab, memo, runOnce, bucket } from './common.js';

const SIZES = [1000, 2000, 4000];
const LIGHT = [400, 800, 1600]; // look-alike cases: quadratic suspects everywhere, so the labs run at smaller sizes
const sizesFor = (opts) => (opts?.hard ? LIGHT : SIZES);
const tag = (opts) => (opts?.hard ? ':light' : '');
const KINDS = [['cmp', 'comparisons'], ['swap', 'swaps'], ['write', 'writes'], ['read', 'reads']];
const KEYS = 1000; // keys are drawn from 0..999

const exec = (algo) => (a, t) => algo.run(a, t);
const randomKeys = (n, rng, k = KEYS) => Array.from({ length: n }, () => randInt(rng, k));

export const SHAPES = {
  random: { label: 'random', make: (n, rng) => randomKeys(n, rng) },
  sorted: { label: 'already sorted', make: (n, rng) => randomKeys(n, rng).sort((x, y) => x - y) },
  reversed: { label: 'reversed', make: (n, rng) => randomKeys(n, rng).sort((x, y) => y - x) },
  equal: { label: 'all equal', make: (n) => new Array(n).fill(500) },
  turtle: {
    label: 'sorted, smallest moved to the end',
    make: (n, rng) => { const a = randomKeys(n, rng, KEYS - 1).map((x) => x + 1).sort((x, y) => x - y); a.push(0); a.shift(); return a; },
  },
  wide: { label: 'keys up to a million', make: (n, rng) => randomKeys(n, rng, 1000000) },
};

export const sortDomain = {
  id: 'sort',
  unit: 'comparisons + swaps/writes',

  footage(algo, rng, opts = {}) {
    const n = algo.id === 'timsort' ? 12 : 10;
    const big = algo.id === 'radix';
    const a = Array.from({ length: n }, () => (big ? 10 + randInt(rng, 90) : 1 + randInt(rng, 9)));
    // look-alike cases: the first half arrives already in order, so the usual tells only show up later in the replay
    if (opts.hard) a.splice(0, n >> 1, ...a.slice(0, n >> 1).sort((x, y) => x - y));
    const t = new Tracer({ record: true, seed: randInt(rng, 1e9), maxFrames: 220 });
    t.snap({ a: [...a], hl: [], done: [], msg: 'the evidence, before' });
    algo.run(a, t, undefined, algo.id === 'timsort' ? { minMerge: 4 } : undefined);
    return { kind: 'bars', frames: t.frames, note: algo.id === 'timsort' ? 'minimum run shrunk to 3 for the camera' : null };
  },

  /**
   * opts (look-alike cases only): `hard` halves the sizes and prints the input
   * shape on the note; `shape` picks which input the lab measures.
   */
  timing(algo, opts) {
    const shape = opts?.shape;
    if (shape && shape !== 'random') {
      // the same measurement as the interrogation experiment of that name, so it reveals the same fact
      return memo(`${algo.id}:timing:${shape}${tag(opts)}`, () => ({ ...this.interrogate(algo, shape, opts), perRun: `input: ${SHAPES[shape].label}`, factKey: `x:${shape}`, shape: SHAPES[shape].label }));
    }
    const lab = memo(`${algo.id}:timing${tag(opts)}`, () => timingLab({ exec: exec(algo), make: SHAPES.random.make, sizes: sizesFor(opts), kinds: KINDS }));
    return opts?.hard ? { ...lab, perRun: 'input: random keys' } : lab;
  },

  memory(algo, opts) {
    return memo(`${algo.id}:memory${tag(opts)}`, () => memoryLab({ exec: exec(algo), make: SHAPES.random.make, sizes: sizesFor(opts) }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const st = stability(algo);
      const rnd = runOnce(exec(algo), SHAPES.random.make, 2000);
      const srt = runOnce(exec(algo), SHAPES.sorted.make, 2000);
      const r = srt.t.total() / rnd.t.total();
      const cmps = rnd.t.get('cmp');
      return [
        { id: 'stable', label: 'Stable', value: st.stable, yes: 'STABLE', no: 'UNSTABLE', detail: st.detail, demo: st.demo },
        { id: 'recursive', label: 'Recursive', value: rnd.t.maxDepth > 1, yes: 'RECURSIVE', no: 'ITERATIVE', detail: rnd.t.maxDepth > 1 ? `called itself, ${rnd.t.maxDepth} deep` : 'never called itself' },
        { id: 'adaptive', label: 'Adaptive', value: r < 0.25, yes: 'ADAPTIVE', no: 'NOT ADAPTIVE', detail: `sorted input took ${(r * 100).toFixed(r < 0.01 ? 2 : 0)}% of the random-input work` },
        { id: 'comparison', label: 'Compares keys', value: cmps > 0, yes: 'COMPARISONS', no: 'NO COMPARISONS', detail: cmps > 0 ? `${fmt(cmps)} key comparisons (n = 2,000)` : 'never compared two keys: it tallied / bucketed them' },
      ];
    });
  },

  experiments: [
    { id: 'random', label: 'Random keys', desc: 'the baseline' },
    { id: 'sorted', label: 'Already sorted', desc: 'is it lazy when the work is done?' },
    { id: 'reversed', label: 'Reversed', desc: 'the worst order for many' },
    { id: 'equal', label: 'All keys equal', desc: 'some partitions hate ties' },
    { id: 'turtle', label: 'Sorted, smallest at the end', desc: 'one small item far from home' },
    { id: 'wide', label: 'Keys up to 1,000,000', desc: 'does the key range matter?' },
  ],

  /** Offered only by cases that list them (the look-alike desk). */
  extraExperiments: [
    { id: 'looks', label: 'Count looks per move', desc: 'random keys: comparisons for every swap or write' },
    { id: 'halfway', label: 'Stop it halfway', desc: 'pull the plug at half its work: what is settled?' },
  ],

  interrogate(algo, id, opts) {
    return memo(`${algo.id}:x:${id}${tag(opts)}`, () => {
      if (id === 'looks') return looksPerMove(algo);
      if (id === 'halfway') return halfway(algo);
      const sizes = sizesFor(opts);
      const lab = timingLab({ exec: exec(algo), make: SHAPES[id].make, sizes, kinds: KINDS, seed: 11 });
      if (id === 'wide') {
        const base = timingLab({ exec: exec(algo), make: SHAPES.random.make, sizes, kinds: KINDS, seed: 11 });
        const vs = lab.rows[2].total / base.rows[2].total;
        const cls = bucket(vs, [[1.5, 'same'], [10, 'costlier'], [Infinity, 'way costlier']]);
        return { ...lab, vs, cls, verdict: cls === 'same' ? `about the same work as keys 0–999 (×${vs.toFixed(1)})` : `×${fmt(vs)} the work of keys 0–999 at n = ${fmt(sizes[2])}` };
      }
      return { ...lab, verdict: `×${lab.ratio.toFixed(2)} per doubling` };
    });
  },
};

/** Comparisons made per swap / write on random keys. */
function looksPerMove(algo) {
  const n = 2000;
  const { t } = runOnce(exec(algo), SHAPES.random.make, n, 11);
  const looks = t.get('cmp'), moves = t.get('swap') + t.get('write');
  const r = looks / Math.max(1, moves);
  const cls = bucket(r, LOOK_BANDS);
  return { custom: [['comparisons', fmt(looks)], ['swaps + writes', fmt(moves)], ['looks per move', r >= 10 ? fmt(r) : r.toFixed(2)]], cls, r, verdict: `${r >= 10 ? fmt(r) : r.toFixed(2)} comparisons per move (${cls})` };
}
const LOOK_BANDS = [[0.25, 'far fewer looks than moves'], [0.75, 'a look every other move'], [1.25, 'one look per move'], [1.75, 'a look and a half per move'], [3, 'two looks per move'], [Infinity, 'mostly looking']];

/** Run on a shuffled 0..n−1, halt at half the full run's operation count and inspect the array. */
function halfway(algo) {
  const n = 600, seed = 23;
  const make = () => shuffleWith(makeRng(seed), Array.from({ length: n }, (_, i) => i));
  const full = new Tracer({ seed });
  algo.run(make(), full);
  const budget = Math.floor(full.total() / 2);
  const t = new Tracer({ seed });
  const count = t.op.bind(t);
  let used = 0;
  const HALT = {};
  t.op = (kind, k = 1) => { count(kind, k); used += k; if (used >= budget) throw HALT; };
  const a = make();
  try { algo.run(a, t); } catch (e) { if (e !== HALT) throw e; }
  let front = 0, back = 0, run = 1;
  while (front < n && a[front] === front) front++;
  while (back < n - front && a[n - 1 - back] === n - 1 - back) back++;
  // an item caught mid-move may break the order once: tolerate a single step down
  for (let dips = 0; run < n; run++) if (a[run - 1] > a[run] && ++dips > 1) break;
  const settled = Math.floor(n / 20);
  const cls = front >= settled && back >= settled ? 'both ends settled' : back >= settled ? 'back end settled' : front >= settled ? 'front end settled'
    : run >= n / 4 ? 'front in order, not final' : 'neither end settled';
  return {
    custom: [['stopped after', `${fmt(budget)} of ${fmt(full.total())} steps (n = ${n})`], ['front items already final', fmt(front)], ['back items already final', fmt(back)], ['front stretch in order', `${fmt(run)} (one item in transit allowed)`]],
    cls, verdict: cls,
  };
}

/** Sort tagged items with duplicate keys and report whether equal keys kept their order. */
function stability(algo) {
  const TAGS = 'abcdefghijklmnopqrstuvwxyz';
  const tagged = (rng, n) => {
    const seen = {};
    return Array.from({ length: n }, () => {
      const k = 1 + randInt(rng, 3);
      seen[k] = (seen[k] ?? -1) + 1;
      return { k, tag: TAGS[seen[k]] };
    });
  };
  const broke = (out) => out.some((x, i) => i > 0 && out[i - 1].k === x.k && out[i - 1].tag > x.tag);
  let first = null;
  for (let seed = 1; seed <= 400; seed++) {
    const rng = makeRng(seed);
    const input = tagged(rng, 7);
    const out = algo.run([...input], new Tracer({ seed }), (x) => x.k);
    if (!first) first = { input, out };
    if (broke(out)) return { stable: false, demo: { input, out }, detail: 'equal keys came out in a different order' };
  }
  // stable: also confirm on longer inputs
  for (let seed = 1; seed <= 100; seed++) {
    const rng = makeRng(1000 + seed);
    const input = tagged(rng, 8 + randInt(rng, 8));
    if (broke(algo.run([...input], new Tracer({ seed }), (x) => x.k))) return { stable: false, demo: first, detail: 'equal keys came out in a different order' };
  }
  return { stable: true, demo: first, detail: 'equal keys kept their original order (500 trials)' };
}

export { growthClass, doublingRatio };
