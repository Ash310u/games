import { Tracer, makeRng, randInt } from '../engine/tracer.js';
import { timingLab, memoryLab, memo, bucket } from './common.js';

const KINDS = [['lookup', 'lookups'], ['update', 'bookkeeping'], ['scan', 'victim scans'], ['evict', 'evictions']];
const K = 8;

/** Skewed request stream: low keys are much more popular. */
const zipf = (n, rng, keys = 64) => Array.from({ length: n }, () => Math.floor(keys * Math.pow(rng(), 2.5)));
const exec = (algo, k = K) => (reqs, t) => algo.run(reqs, k, t);
const hitRate = (algo, reqs, k) => { const r = algo.run(reqs, k, new Tracer()); return r.hits / reqs.length; };

const L = (s) => s.split('').map((c) => c.charCodeAt(0) - 65);
const EXP = {
  loop: () => { const r = []; for (let i = 0; i < 400; i++) r.push(i % (K + 1)); return r; },
  hot: () => zipf(2000, makeRng(3)),
  scan: () => { const r = []; for (let round = 0; round < 20; round++) { for (let i = 0; i < 30; i++) r.push(i % 4); for (let i = 0; i < 12; i++) r.push(100 + round * 12 + i); } return r; },
  regular: () => { const r = []; for (let i = 0; i < 300; i++) { r.push(0); r.push(1 + i); } return r; },
};
const RATE = [[0.01, '0%'], [0.33, 'low'], [0.7, 'medium'], [Infinity, 'high']];

export const cacheDomain = {
  id: 'cache',
  unit: 'lookups + bookkeeping',

  footage(algo, rng, opts = {}) {
    // look-alike cases: no early hits, so the first evictions look the same for several policies
    const base = (opts.hard ? ['ABCDEBAFBCAD', 'ABCDBEAFCBAE', 'ABCDEAFBGABC', 'ABCDCEBFABCD'] : ['ABCADEABFACB', 'ABCABDAEBCAD', 'ABACDABEACBD', 'AABCDAEBACDB'])[randInt(rng, 4)];
    const t = new Tracer({ record: true });
    algo.run(L(base), 3, t);
    return { kind: 'cache', frames: t.frames, k: 3, note: '3 slots · 12 requests' };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({ ...timingLab({ exec: exec(algo), make: (n, rng) => zipf(n, rng), sizes: [1000, 2000, 4000], kinds: KINDS, sizeLabel: 'requests' }), perRun: `${K} slots, 64 distinct keys` }));
  },

  memory(algo) {
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: exec(algo), make: (n, rng) => zipf(n, rng), sizes: [1000, 2000, 4000], sizeLabel: 'requests' }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const r1 = algo.run(L('ABCAD'), 3, new Tracer());
      const victim = String.fromCharCode(65 + r1.evictions[0]);
      const scanHits = (() => {
        const reqs = L('ABABABAB').concat([10, 11, 12, 13, 14, 15]).concat(L('AB'));
        const t = new Tracer();
        const r = algo.run(reqs, 4, t);
        const before = algo.run(reqs.slice(0, -2), 4, new Tracer()).hits;
        return r.hits - before;
      })();
      const seq = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
      const m3 = algo.run(seq, 3, new Tracer()).misses, m4 = algo.run(seq, 4, new Tracer()).misses;
      return [
        { id: 'stalest', label: 'Evicts the stalest', value: victim === 'B', yes: 'RECENCY MATTERS', no: 'RECENCY IGNORED', detail: `requests A B C A D with 3 slots: evicted ${victim}` },
        { id: 'scanResistant', label: 'Survives a scan', value: scanHits > 0, yes: 'SCAN-RESISTANT', no: 'FLUSHED BY SCANS', detail: `A B A B … then 6 one-off keys, then A B again: ${scanHits} of 2 still cached` },
        { id: 'belady', label: "Belady's anomaly", value: m4 > m3, yes: 'MORE SLOTS, MORE MISSES', no: 'MORE SLOTS NEVER HURT', detail: `classic trace 1 2 3 4 1 2 5 1 2 3 4 5: ${m3} misses with 3 slots, ${m4} with 4` },
      ];
    });
  },

  experiments: [
    { id: 'loop', label: `Loop over ${K + 1} keys`, desc: `one more than the ${K} slots` },
    { id: 'hot', label: 'A few popular keys', desc: 'skewed, realistic traffic' },
    { id: 'scan', label: 'Hot set + one-off scans', desc: '4 hot keys, interrupted by 12 strangers' },
    { id: 'regular', label: 'A regular among strangers', desc: 'A, stranger, A, stranger… (2 slots)' },
  ],

  /** Offered only by cases that list them (the look-alike desk). */
  extraExperiments: [
    { id: 'order', label: 'Load A B C D, use them D C B A, ask for E', desc: '4 slots, everyone used once more: who goes?' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => {
      if (id === 'order') {
        const r = algo.run(L('ABCDDCBAE'), 4, new Tracer());
        const cls = String.fromCharCode(65 + r.evictions[0]);
        return { custom: [['requests', 'A B C D D C B A E'], ['slots', '4'], ['evicted for E', cls]], cls, verdict: `evicted ${cls} to make room for E` };
      }
      const reqs = EXP[id]();
      const r = algo.run(reqs, id === 'regular' ? 2 : K, new Tracer());
      const rate = r.hits / reqs.length;
      const cls = bucket(rate, RATE);
      return { custom: [['requests', String(reqs.length)], ['hits', String(r.hits)], ['hit rate', `${(rate * 100).toFixed(1)}%`]], cls, rate, verdict: `hit rate ${(rate * 100).toFixed(1)}% (${cls})` };
    });
  },
};
export { hitRate };

// ---------------- containers ----------------

const DS_KINDS = [['push', 'pushes'], ['pop', 'pops'], ['cmp', 'compares']];
const fill = (n, rng) => { const ops = []; for (let i = 0; i < n; i++) ops.push(['push', randInt(rng, 1000)]); for (let i = 0; i < n; i++) ops.push(['pop']); return ops; };
const pushAll = (xs) => [...xs.map((x) => ['push', x]), ...xs.map(() => ['pop'])];
const DS_EXP = {
  ascending: () => pushAll([1, 2, 3, 4, 5, 6]),
  descending: () => pushAll([6, 5, 4, 3, 2, 1]),
  interleaved: () => [['push', 5], ['push', 2], ['pop'], ['push', 8], ['push', 1], ['pop'], ['pop'], ['push', 3], ['pop'], ['pop']],
};

export const dsDomain = {
  id: 'ds',
  unit: 'pushes + pops (+ compares)',

  footage(algo, rng) {
    const ops = [];
    let size = 0;
    for (let i = 0; i < 12; i++) {
      if (size > 0 && (size >= 4 || rng() < 0.35) && i > 2) { ops.push(['pop']); size--; } else { ops.push(['push', 1 + randInt(rng, 9)]); size++; }
    }
    while (size-- > 0) ops.push(['pop']);
    const t = new Tracer({ record: true });
    algo.run(ops, t);
    return { kind: 'ds', frames: t.frames, note: `${ops.filter((o) => o[0] === 'push').length} arrivals, then everyone leaves` };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({ ...timingLab({ exec: (ops, t) => algo.run(ops, t), make: fill, sizes: [1000, 2000, 4000], kinds: DS_KINDS, sizeLabel: 'items (pushed, then popped)' }) }));
  },

  memory(algo) {
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: (ops, t) => algo.run(ops, t), make: fill, sizes: [1000, 2000, 4000], sizeLabel: 'items' }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const xs = [3, 1, 4, 1, 5, 9, 2, 6];
      const out = algo.run(pushAll(xs), new Tracer());
      const s = out.join(' ');
      return [
        { id: 'lifo', label: 'Last in, first out', value: s === [...xs].reverse().join(' '), yes: 'LIFO', no: 'NOT LIFO', detail: `in: ${xs.join(' ')} → out: ${s}` },
        { id: 'fifo', label: 'First in, first out', value: s === xs.join(' '), yes: 'FIFO', no: 'NOT FIFO', detail: `in: ${xs.join(' ')} → out: ${s}` },
        { id: 'byValue', label: 'Ordered by value', value: s === [...xs].sort((a, b) => a - b).join(' '), yes: 'BY VALUE', no: 'NOT BY VALUE', detail: `in: ${xs.join(' ')} → out: ${s}` },
      ];
    });
  },

  experiments: [
    { id: 'ascending', label: 'Push 1 2 3 4 5 6, pop all', desc: 'ascending arrivals' },
    { id: 'descending', label: 'Push 6 5 4 3 2 1, pop all', desc: 'descending arrivals' },
    { id: 'interleaved', label: 'Push 5 2, pop, push 8 1, pop ×2, push 3, pop ×2', desc: 'mixed traffic' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => {
      const out = algo.run(DS_EXP[id](), new Tracer());
      const cls = out.join(' ');
      return { custom: [['popped', cls]], cls, verdict: `came out as ${cls}` };
    });
  },
};
