import { Tracer, makeRng, randInt, shuffleWith } from '../engine/tracer.js';
import { fmt } from '../engine/classify.js';
import { timingLab, memoryLab, memo, bucket } from './common.js';

const SIZES = [1000, 2000, 4000];
const Q = 300; // queries per measured run
const KINDS = [['probe', 'probes']];

/** Sorted, distinct, roughly uniform values. */
const uniform = (n, rng) => Array.from({ length: n }, (_, i) => i * 10 + randInt(rng, 10));
/** Sorted, distinct, heavily skewed values (cubic growth). */
const skewed = (n, rng) => Array.from({ length: n }, (_, i) => i * i * i + randInt(rng, 2));

/** Input = { a, queries }; exec runs every query. */
const batch = (algo) => ({ a, queries }, t) => queries.map((x) => algo.run(a, x, t));
const present = (a, rng, count = Q) => Array.from({ length: count }, () => a[randInt(rng, a.length)]);
/** Evenly spread targets: every part of the list gets asked about equally. */
const spread = (a, count = Q) => Array.from({ length: count }, (_, i) => a[Math.floor(((i + 0.5) * a.length) / count)]);

const SHAPES = {
  random: (n, rng) => { const a = uniform(n, rng); return { a, queries: spread(a) }; },
  front: (n, rng) => { const a = uniform(n, rng); return { a, queries: Array.from({ length: Q }, () => a[randInt(rng, 3)]) }; },
  missing: (n, rng) => { const a = uniform(n, rng).map((x) => x * 2); return { a, queries: Array.from({ length: Q }, () => a[randInt(rng, n)] + 1) }; },
  skewed: (n, rng) => { const a = skewed(n, rng); return { a, queries: present(a, rng) }; },
};

const PROBE_BANDS = [[5, 'a few'], [40, 'about a dozen'], [Infinity, 'dozens+']];

export const searchDomain = {
  id: 'search',
  unit: 'probes (array reads)',

  footage(algo, rng, opts = {}) {
    const n = 12;
    const set = new Set();
    while (set.size < n) set.add(2 + randInt(rng, 97));
    const a = [...set].sort((x, y) => x - y);
    let x = a[2 + randInt(rng, n - 3)];
    if (opts.hard) {
      // look-alike cases: skip targets found on the first or second look, so there is a method to watch
      const probes = (v) => { const dry = new Tracer(); algo.run(a, v, dry); return dry.get('probe'); };
      for (let k = 0; k < n && probes(x) < 3; k++) x = a[(a.indexOf(x) + 1) % n];
    }
    const t = new Tracer({ record: true });
    t.snap({ a: [...a], hl: [], msg: `wanted: ${x}`, range: [0, n - 1] });
    const at = algo.run(a, x, t);
    t.snap({ a: [...a], hl: at >= 0 ? [[at, 'found']] : [], msg: at >= 0 ? `found ${x} at slot ${at}` : 'not found', range: null });
    t.frames.forEach((f) => { f.target = x; });
    return { kind: 'bars', frames: t.frames, note: `looking for ${x}` };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({ ...timingLab({ exec: batch(algo), make: SHAPES.random, sizes: SIZES, kinds: KINDS }), perRun: `${Q} lookups per size` }));
  },

  memory(algo) {
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: batch(algo), make: SHAPES.random, sizes: SIZES }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      // 1. does it need sorted data? run on a shuffled list
      const rng = makeRng(5);
      let found = 0;
      const total = 200;
      for (let k = 0; k < total; k++) {
        const a = shuffleWith(rng, uniform(64, rng));
        const x = a[randInt(rng, a.length)];
        if (algo.run(a, x, new Tracer()) >= 0) found++;
      }
      // 2. probe pattern on sorted data
      const a = uniform(1000, makeRng(9));
      const qs = present(a, makeRng(10), 100);
      let steps = 0, unit = 0;
      for (const x of qs) {
        const t = new Tracer({ keep: true });
        algo.run(a, x, t);
        for (let i = 1; i < t.log.length; i++) { steps++; if (Math.abs(t.log[i] - t.log[i - 1]) === 1) unit++; }
      }
      const seqShare = steps ? unit / steps : 1;
      // 3. do probe positions depend on the values (not just the order)?
      const n = 500;
      const u = uniform(n, makeRng(3)), s = skewed(n, makeRng(3));
      let differ = 0;
      for (let k = 0; k < 50; k++) {
        const i = randInt(makeRng(100 + k), n);
        const t1 = new Tracer({ keep: true }), t2 = new Tracer({ keep: true });
        algo.run(u, u[i], t1); algo.run(s, s[i], t2);
        if (t1.log.join() !== t2.log.join()) differ++;
      }
      return [
        { id: 'needsSorted', label: 'Needs sorted data', value: found < total, yes: 'NEEDS SORTED', no: 'ANY ORDER', detail: `on shuffled lists it found ${found} of ${total} targets` },
        { id: 'sequential', label: 'Walks slot by slot', value: seqShare > 0.9, yes: 'SEQUENTIAL', no: 'JUMPS AROUND', detail: `${Math.round(seqShare * 100)}% of moves were to the next slot` },
        { id: 'valueGuided', label: 'Aims by value', value: differ > 0, yes: 'VALUE-GUIDED', no: 'ORDER-ONLY', detail: differ ? `same position, different values: probed elsewhere ${differ}/50 times` : 'same position, different values: identical probe path every time' },
      ];
    });
  },

  experiments: [
    { id: 'front', label: 'Target near the front', desc: 'one of the first three items' },
    { id: 'missing', label: 'Target not present', desc: 'how long until it gives up?' },
    { id: 'skewed', label: 'Lopsided values', desc: 'values bunch up at the start' },
    { id: 'unsorted', label: 'Shuffled list', desc: 'does it still find things?' },
  ],

  /** Offered only by cases that list them (the look-alike desk). */
  extraExperiments: [
    { id: 'first', label: 'Where is the first look?', desc: 'sorted list of 1,000: the very first slot it reads' },
    { id: 'grow', label: 'Add 500 items at the end', desc: 'same target: does the first look move?' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => {
      if (id === 'first' || id === 'grow') {
        const big = uniform(1500, makeRng(31));
        const small = big.slice(0, 1000);
        const x = small[800];
        const firstOf = (a) => { const t = new Tracer({ keep: true }); algo.run(a, x, t); return t.log[0]; };
        const p = firstOf(small);
        if (id === 'first') {
          const pct = (p / 999) * 100;
          const cls = pct < 5 ? 'the front' : pct > 45 && pct < 55 ? 'the middle' : 'off-centre';
          return { custom: [['list', '1,000 sorted items'], ['first slot read', `${fmt(p)} (${pct.toFixed(0)}% of the way in)`]], cls, verdict: `first look at slot ${fmt(p)}: ${cls}` };
        }
        const q = firstOf(big);
        const cls = p === q ? 'same slot' : 'moved';
        return { custom: [['first look, 1,000 items', `slot ${fmt(p)}`], ['first look, 1,500 items', `slot ${fmt(q)}`]], cls, verdict: p === q ? `still slot ${fmt(p)}: the first look ignored the longer list` : `moved from slot ${fmt(p)} to slot ${fmt(q)}` };
      }
      if (id === 'unsorted') {
        const rng = makeRng(21);
        let found = 0;
        const total = 200;
        for (let k = 0; k < total; k++) {
          const a = shuffleWith(rng, uniform(1000, rng));
          if (algo.run(a, a[randInt(rng, a.length)], new Tracer()) >= 0) found++;
        }
        const cls = found === total ? 'all found' : 'missed some';
        return { custom: [['targets hidden', fmt(total)], ['found', fmt(found)]], cls, verdict: found === total ? 'found every target in a shuffled list' : `missed ${total - found} of ${total} targets` };
      }
      const lab = timingLab({ exec: batch(algo), make: SHAPES[id], sizes: SIZES, kinds: KINDS, seed: 13 });
      const avg = lab.rows[2].total / Q;
      const cls = bucket(avg, PROBE_BANDS);
      return { ...lab, perRun: `${Q} lookups per size`, avg, cls, verdict: `about ${avg < 10 ? avg.toFixed(1) : fmt(avg)} probes per lookup at n = 4,000 (${cls})` };
    });
  },
};

// ---- pair sum ----

/** Sorted, distinct even values; an odd target can never be hit. */
const evens = (n, rng) => Array.from({ length: n }, (_, i) => 2 * (i * 4 + randInt(rng, 4)));
const PAIR = {
  none: (n, rng) => ({ a: evens(n, rng), target: 1 }),
  ends: (n, rng) => { const a = evens(n, rng); a[0] += 1; return { a, target: a[0] + a[n - 1] }; },
  middle: (n, rng) => { const a = evens(n, rng); const m = n >> 1; a[m] += 1; return { a, target: a[m] + a[m + 1] }; },
};
const pairExec = (algo) => ({ a, target }, t) => algo.run(a, target, t);
const PAIR_KINDS = [['probe', 'reads'], ['cmp', 'sum checks'], ['hash', 'hash-set ops']];

export const pairDomain = {
  id: 'pairsum',
  unit: 'reads + checks',

  footage(algo, rng) {
    const n = 12;
    const set = new Set();
    while (set.size < n) set.add(1 + randInt(rng, 60));
    const a = [...set].sort((x, y) => x - y);
    const i = randInt(rng, 5), j = 6 + randInt(rng, 6);
    const target = a[i] + a[j];
    const t = new Tracer({ record: true });
    t.snap({ a: [...a], hl: [], msg: `wanted: two values adding up to ${target}`, target });
    const r = algo.run(a, target, t);
    t.snap({ a: [...a], hl: r ? [[r[0], 'found'], [r[1], 'found']] : [], msg: r ? `${a[r[0]]} + ${a[r[1]]} = ${target}` : 'no pair', target });
    t.frames.forEach((f) => { f.sum = target; });
    return { kind: 'bars', frames: t.frames, note: `target sum ${target}` };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({ ...timingLab({ exec: pairExec(algo), make: PAIR.none, sizes: SIZES, kinds: PAIR_KINDS }), perRun: 'target with no matching pair' }));
  },

  memory(algo) {
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: pairExec(algo), make: PAIR.none, sizes: SIZES }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const sh = unsortedTrial(algo);
      const { a, target } = PAIR.middle(1000, makeRng(4));
      const t = new Tracer({ keep: true });
      algo.run(a, target, t);
      const reads = new Map();
      t.log.forEach((i) => reads.set(i, (reads.get(i) || 0) + 1));
      const maxReads = Math.max(...reads.values());
      const ends = t.log[0] === 0 && t.log[1] === a.length - 1;
      return [
        { id: 'needsSorted', label: 'Needs sorted data', value: sh.found < sh.total, yes: 'NEEDS SORTED', no: 'ANY ORDER', detail: `shuffled lists: found ${sh.found} of ${sh.total} planted pairs` },
        { id: 'hashing', label: 'Uses hashing', value: t.get('hash') > 0, yes: 'HASHING', no: 'NO HASHING', detail: t.get('hash') ? `${fmt(t.get('hash'))} hash-set operations` : 'no hash table touched' },
        { id: 'twoEnds', label: 'Starts at both ends', value: ends, yes: 'BOTH ENDS', no: 'ONE END', detail: `first reads: slot ${t.log[0]}, slot ${t.log[1]}` },
        { id: 'rereads', label: 'Re-reads items', value: maxReads > 2, yes: 'RE-READS', no: 'READS ONCE', detail: `busiest slot was read ${fmt(maxReads)} time${maxReads > 1 ? 's' : ''}` },
      ];
    });
  },

  experiments: [
    { id: 'ends', label: 'Pair at the two ends', desc: 'first + last item' },
    { id: 'middle', label: 'Pair in the middle', desc: 'two neighbours halfway in' },
    { id: 'none', label: 'No pair exists', desc: 'the worst case' },
    { id: 'unsorted', label: 'Shuffled list', desc: 'pair planted in random order' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => {
      if (id === 'unsorted') {
        const sh = unsortedTrial(algo);
        const cls = sh.found === sh.total ? 'all found' : 'missed some';
        return { custom: [['pairs planted', fmt(sh.total)], ['found', fmt(sh.found)]], cls, verdict: cls === 'all found' ? 'found every planted pair' : `missed ${sh.total - sh.found} of ${sh.total} pairs` };
      }
      const lab = timingLab({ exec: pairExec(algo), make: PAIR[id], sizes: SIZES, kinds: PAIR_KINDS, seed: 17 });
      if (id === 'none') return { ...lab, verdict: `×${lab.ratio.toFixed(2)} per doubling` };
      const w = lab.rows[2].total;
      const cls = bucket(w, [[50, 'instant'], [20000, 'a pass or two'], [Infinity, 'grinding']]);
      return { ...lab, cls, verdict: `${fmt(w)} steps at n = 4,000 (${cls})` };
    });
  },
};

function unsortedTrial(algo) {
  const rng = makeRng(33);
  let found = 0;
  const total = 100;
  for (let k = 0; k < total; k++) {
    const a = shuffleWith(rng, evens(200, rng));
    const i = randInt(rng, a.length);
    let j = randInt(rng, a.length - 1); if (j >= i) j++;
    a[i] += 1; // the only odd value: the pair (i, j) is the only odd sum
    const target = a[i] + a[j];
    const r = algo.run(a, target, new Tracer());
    if (r && a[r[0]] + a[r[1]] === target) found++;
  }
  return { found, total };
}
