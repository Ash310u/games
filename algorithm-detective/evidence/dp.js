import { Tracer, makeRng, randInt } from '../engine/tracer.js';
import { fmt } from '../engine/classify.js';
import { knapsackBrute } from '../algos/dp.js';
import { timingLab, memoryLab, memo, bucket } from './common.js';

// ---------------- knapsack ----------------

const KNAP_KINDS = [['cell', 'table cells'], ['cmp', 'take-or-skip checks'], ['sort', 'sort compares'], ['call', 'recursive calls']];
const items = (n, rng) => Array.from({ length: n }, () => ({ w: 1 + randInt(rng, 50), v: 1 + randInt(rng, 100) }));
const knapInput = (W) => (n, rng) => ({ items: items(n, rng), W });
const bruteInput = (n, rng) => { const it = items(n, rng); return { items: it, W: Math.floor(it.reduce((s, x) => s + x.w, 0) / 2) }; };
const knapExec = (algo) => ({ items: it, W }, t) => algo.run(it, W, t);
const knapSizes = (algo) => (algo.id === 'knapBrute' ? [5, 10, 20] : [100, 200, 400]);
const knapMake = (algo) => (algo.id === 'knapBrute' ? bruteInput : knapInput(500));

/** Value relative to the true 0/1 optimum. */
function versusBest(algo, it, W) {
  const r = algo.run(it, W, new Tracer());
  const best = knapsackBrute(it, W, new Tracer()).value;
  return { r, best, cls: r.value === best ? 'best' : r.value < best ? 'below' : 'above' };
}

const TRAP = { items: [{ w: 6, v: 9 }, { w: 5, v: 7 }, { w: 5, v: 7 }], W: 10 }; // ratio-greedy grabs the 6
const GEM = { items: [{ w: 1, v: 10 }, { w: 3, v: 12 }, { w: 4, v: 14 }], W: 5 };

export const knapDomain = {
  id: 'knap',
  unit: 'table cells / checks / calls',

  footage(algo, rng) {
    const it = Array.from({ length: 4 }, () => ({ w: 1 + randInt(rng, 4), v: 1 + randInt(rng, 9) }));
    const W = 7;
    const t = new Tracer({ record: true, maxFrames: 220 });
    const r = algo.run(it, W, t);
    return { kind: 'table', frames: t.frames, rows: ['–', ...it.map((x, i) => `#${i + 1} ${x.w}kg $${x.v}`)], cols: Array.from({ length: W + 1 }, (_, c) => String(c)), colTitle: 'capacity', note: `best haul: $${r.value}` };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({ ...timingLab({ exec: knapExec(algo), make: knapMake(algo), sizes: knapSizes(algo), kinds: KNAP_KINDS, sizeLabel: 'items' }), perRun: algo.id === 'knapBrute' ? 'capacity: half the total weight' : 'capacity fixed at 500' }));
  },

  memory(algo) {
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: knapExec(algo), make: knapMake(algo), sizes: knapSizes(algo), sizeLabel: 'items' }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const rng = makeRng(77);
      let ok = 0;
      const total = 150;
      for (let k = 0; k < total; k++) {
        const it = items(3 + randInt(rng, 6), rng);
        const W = 10 + randInt(rng, 120);
        if (versusBest(algo, it, W).cls === 'best') ok++;
      }
      const reuseIt = [{ w: 3, v: 5 }, { w: 4, v: 6 }];
      const re = algo.run(reuseIt, 6, new Tracer());
      const reused = re.picks.some((p) => p > 1);
      const t = new Tracer();
      algo.run(TRAP.items, TRAP.W, t);
      return [
        { id: 'optimal', label: 'Always optimal', value: ok === total, yes: 'ALWAYS OPTIMAL', no: 'SOMETIMES WRONG', detail: `matched the true 0/1 best on ${ok} of ${total} random bags` },
        { id: 'reuse', label: 'Takes an item twice', value: reused, yes: 'REUSES ITEMS', no: 'EACH ITEM ONCE', detail: `items 3kg/$5 and 4kg/$6, bag of 6kg: took ${re.picks.map((p, i) => `${p}× #${i + 1}`).join(', ')} = $${re.value}` },
        { id: 'table', label: 'Fills a table', value: t.get('cell') > 0, yes: 'FILLS A TABLE', no: 'NO TABLE', detail: t.get('cell') ? `${fmt(t.get('cell'))} cells for a 3-item, 10kg bag` : 'no table at all' },
        { id: 'recursive', label: 'Recursive', value: t.maxDepth > 1, yes: 'RECURSIVE', no: 'ITERATIVE', detail: t.maxDepth > 1 ? `call stack ${t.maxDepth} deep for 3 items` : 'never called itself' },
      ];
    });
  },

  experiments: [
    { id: 'trap', label: 'The ratio trap', desc: '6kg $9 vs two 5kg $7, bag 10kg' },
    { id: 'gem', label: 'A tiny gem', desc: '1kg $10 among bulky items, bag 5kg' },
    { id: 'doubleCap', label: 'Double the bag', desc: 'same 16 items, capacity ×2' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => {
      if (id === 'doubleCap') {
        const it = items(16, makeRng(12));
        const W = Math.floor(it.reduce((s, x) => s + x.w, 0) / 4);
        const a = new Tracer(), b = new Tracer();
        algo.run(it, W, a); algo.run(it, 2 * W, b);
        const r = b.total() / a.total();
        const cls = bucket(r, [[1.3, 'same'], [Infinity, 'grows']]);
        return { custom: [[`bag ${W}kg`, `${fmt(a.total())} steps`], [`bag ${2 * W}kg`, `${fmt(b.total())} steps`]], cls, verdict: cls === 'same' ? `work barely moved (×${r.toFixed(2)})` : `work grew ×${r.toFixed(2)} with the bag` };
      }
      const { items: it, W } = id === 'trap' ? TRAP : GEM;
      const { r, best, cls } = versusBest(algo, it, W);
      return {
        custom: [['took', r.picks.map((p, i) => (p ? `${p > 1 ? `${p}× ` : ''}#${i + 1}` : null)).filter(Boolean).join(' + ') || 'nothing'], ['haul', `$${r.value}`], ['best 0/1 haul', `$${best}`]],
        cls,
        verdict: cls === 'best' ? 'found the best 0/1 haul' : cls === 'below' ? 'settled for less than the best' : 'beat the 0/1 best by taking an item more than once',
      };
    });
  },
};

// ---------------- two strings ----------------

const ALPHA = 'acgt';
const rstr = (n, rng, al = ALPHA) => Array.from({ length: n }, () => al[randInt(rng, al.length)]).join('');
const pairInput = (n, rng) => ({ a: rstr(n, rng), b: rstr(n, rng) });
const strExec = (algo) => ({ a, b }, t) => algo.run(a, b, t);
const STR_KINDS = [['cell', 'table cells'], ['cmp', 'char compares']];
const SIZES = [100, 200, 400];

export const WORD_PAIRS = [['kitten', 'sitting'], ['sunday', 'saturday'], ['detect', 'defect'], ['crime', 'grime'], ['motive', 'emotive'], ['alibi', 'alias'], ['clue', 'glued'], ['thief', 'chief'], ['suspect', 'aspect'], ['police', 'polite']];

export const LATE_PAIRS = [['police', 'poliec'], ['forgery', 'forgeyr'], ['ransom', 'ranson'], ['witness', 'witnses'], ['ledger', 'ledgre'], ['motive', 'motiev']];

function outcome(v, n) {
  if (v === null) return 'invalid';
  if (v === 0) return 'zero';
  if (v === n) return 'full';
  if (v <= 2) return 'tiny';
  if (v >= n - 2) return 'almost full';
  return 'partial';
}
const STR_EXP = {
  identical: (s) => [s, s],
  empty: (s) => [s, ''],
  shifted: (s) => [s, `x${s.slice(0, -1)}`],
  scattered: (s) => [s, [...s].map((c, i) => (i % 3 === 2 ? 'x' : c)).join('')],
  swaps: (s) => [s, s[0] + s[2] + s[1] + s.slice(3, -3) + s[s.length - 2] + s[s.length - 3] + s[s.length - 1]],
};

export const strDpDomain = {
  id: 'strdp',
  unit: 'table cells + char compares',

  footage(algo, rng, opts = {}) {
    // look-alike cases: pairs whose only difference sits at the very end, so the tables agree until the last cells
    const pairs = opts.hard ? LATE_PAIRS : WORD_PAIRS;
    const [a, b] = pairs[randInt(rng, pairs.length)];
    const t = new Tracer({ record: true, maxFrames: 260 });
    const r = algo.run(a, b, t);
    return { kind: 'table', frames: t.frames, rows: ['–', ...a], cols: ['–', ...b], note: `"${a}" vs "${b}" → ${r}` };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({ ...timingLab({ exec: strExec(algo), make: pairInput, sizes: SIZES, kinds: STR_KINDS, sizeLabel: 'length of each string' }) }));
  },

  memory(algo) {
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: strExec(algo), make: pairInput, sizes: SIZES, sizeLabel: 'length of each string' }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const t = new Tracer();
      const v = algo.run('detective', 'defective', t);
      const uneq = algo.run('crime', 'crimes', new Tracer());
      const ul = t.get('up') + t.get('left');
      return [
        { id: 'minimizes', label: 'Minimizes', value: t.get('min') > 0, yes: 'TAKES MINIMUMS', no: 'NO MINIMUMS', detail: t.get('min') ? `chose a minimum ${fmt(t.get('min'))} times` : 'never took a minimum' },
        { id: 'upLeft', label: 'Looks up & left', value: ul > 0, yes: 'UP + LEFT + DIAGONAL', no: 'DIAGONAL ONLY', detail: ul ? `read the cell above / to the left ${fmt(ul)} times` : 'each cell only looked at its diagonal neighbour (if anything)' },
        { id: 'equalOnly', label: 'Equal lengths only', value: uneq === null, yes: 'EQUAL LENGTHS ONLY', no: 'ANY LENGTHS', detail: `"crime" vs "crimes" → ${uneq === null ? 'refused' : uneq}; "detective" vs "defective" → ${v}` },
      ];
    });
  },

  experiments: [
    { id: 'identical', label: 'Two identical strings', desc: '"stakeout" twice' },
    { id: 'empty', label: 'One string empty', desc: '"stakeout" vs ""' },
    { id: 'shifted', label: 'Shifted by one', desc: '"stakeout" vs "xstakeou"' },
    { id: 'scattered', label: 'Every third letter blotted', desc: '"stakeout" vs "stxkexut"' },
  ],

  /** Offered only by cases that list them (the look-alike desk). */
  extraExperiments: [
    { id: 'swaps', label: 'Two neighbour swaps', desc: '"stakeout" vs "satkeuot"' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => {
      const s = 'stakeout';
      const [a, b] = STR_EXP[id](s);
      const v = algo.run(a, b, new Tracer());
      const cls = outcome(v, s.length);
      return { custom: [['inputs', `"${a}" vs "${b}"`], ['answer', v === null ? 'refused (lengths differ)' : String(v)]], cls, verdict: `answer ${v === null ? 'refused' : v}: ${cls} (length ${s.length})` };
    });
  },
};
