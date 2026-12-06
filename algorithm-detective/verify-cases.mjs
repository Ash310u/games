#!/usr/bin/env node
/**
 * Algorithm Detective verifier: `node algorithm-detective/verify-cases.mjs`
 *
 * 1. Runs every instrumented algorithm on many random inputs and checks its
 *    output against an independent reference.
 * 2. Re-measures every evidence fact (growth class, space/depth class,
 *    fingerprints, experiment outcomes) and checks it equals the claims in
 *    algos/facts.js, and that growth ratios sit safely inside their bands.
 * 3. Checks the case files: suspects exist, aliases are unambiguous, every
 *    look-alike can be struck off by some evidence, footage renders.
 * 4. Commissioner desk: the full evidence leaves only the culprit standing, no
 *    single clue (or experiment) does, every red herring really is true of the
 *    culprit and of the suspects it points at, titles give nothing away, and
 *    no clue takes too long to compute.
 */
import { Tracer, makeRng, randInt, shuffleWith } from './engine/tracer.js';
import { ALGOS, norm } from './algos/registry.js';
import { FACTS } from './algos/facts.js';
import { CASES, RANKS, casesForRank } from './cases.js';
import { DOMAINS, measureAll, contradictions, experimentsFor, allExperiments, labOpts, clueUnits, factsFrom } from './evidence/index.js';
import { randomGraph, randomDag, refDist, refMst, hopDist, connOps, runGraph } from './evidence/graph.js';
import { makeGraph } from './algos/graphs.js';

let failures = 0, checks = 0;
const fail = (msg) => { failures++; console.log(`  ✗ ${msg}`); };
const ok = (cond, msg) => { checks++; if (!cond) fail(msg); };
const section = (s) => console.log(`\n${s}`);
const T = () => new Tracer({ seed: randInt(Math.random, 1e9) });
const rng = makeRng(2024);
const byDomain = (d) => Object.values(ALGOS).filter((a) => a.domain === d);

// ------------------------------------------------------------ clue cost (measured first, while every lab cache is cold)
const HARD = CASES.filter((c) => c.rank === 'commissioner');
const clueMs = [];
for (const c of HARD) {
  const a = ALGOS[c.culprit], d = DOMAINS[a.domain], opts = labOpts(c);
  const time = (label, fn) => { const t0 = performance.now(); const data = fn(); clueMs.push({ c: c.id, label, ms: performance.now() - t0 }); return data; };
  // exactly the calls the game makes for this case, and the facts they put on the board
  c.shown = {
    ...factsFrom('timing', time('timing lab', () => d.timing(a, opts))),
    ...factsFrom('memory', time('memory report', () => d.memory(a, opts))),
    ...factsFrom('fingerprints', time('fingerprints', () => d.fingerprints(a, opts))),
  };
  for (const x of experimentsFor(c, d)) if (x) Object.assign(c.shown, factsFrom('interrogation', time(`experiment ${x.id}`, () => d.interrogate(a, x.id, opts)), x.id));
  time('footage', () => d.footage(a, makeRng(1), opts));
}

// ------------------------------------------------------------ correctness
section('1. correctness on random inputs');

{ // sorting
  const shapes = [
    (n) => Array.from({ length: n }, () => randInt(rng, 100)),
    (n) => Array.from({ length: n }, () => randInt(rng, 5)),
    (n) => Array.from({ length: n }, () => randInt(rng, 100)).sort((a, b) => a - b),
    (n) => Array.from({ length: n }, () => randInt(rng, 100)).sort((a, b) => b - a),
    (n) => Array.from({ length: n }, (_, i) => n - i),
    (n) => new Array(n).fill(3),
  ];
  for (const a of byDomain('sort')) {
    let bad = 0;
    for (let k = 0; k < 300; k++) {
      const n = randInt(rng, k < 250 ? 70 : 400);
      const arr = shapes[k % shapes.length](n);
      const ref = [...arr].sort((x, y) => x - y);
      a.run(arr, T());
      if (arr.some((x, i) => x !== ref[i])) bad++;
      // keyed objects, too (what the stability test uses)
      const objs = arr.map((x, i) => ({ k: x % 7, i }));
      const refK = objs.map((o) => o.k).sort((x, y) => x - y);
      const out = a.run([...objs], T(), (o) => o.k);
      if (out.some((o, i) => o.k !== refK[i]) || new Set(out.map((o) => o.i)).size !== objs.length) bad++;
    }
    ok(bad === 0, `${a.name}: ${bad} wrong sorts`);
  }
  // timsort with a tiny run size exercises merging paths
  let bad = 0;
  for (let k = 0; k < 300; k++) {
    const arr = Array.from({ length: randInt(rng, 200) }, () => randInt(rng, 20));
    const ref = [...arr].sort((x, y) => x - y);
    ALGOS.timsort.run(arr, T(), undefined, { minMerge: 4 });
    if (arr.some((x, i) => x !== ref[i])) bad++;
  }
  ok(bad === 0, `Timsort (minrun 4): ${bad} wrong sorts`);
}

{ // searching
  for (const a of byDomain('search')) {
    let bad = 0;
    for (let k = 0; k < 400; k++) {
      const n = 1 + randInt(rng, 300);
      const set = new Set();
      while (set.size < n) set.add(randInt(rng, n * 20));
      const arr = [...set].sort((x, y) => x - y);
      const x = arr[randInt(rng, n)];
      const i = a.run(arr, x, T());
      if (arr[i] !== x) bad++;
      const miss = arr[randInt(rng, n)] + 0.5;
      if (a.run(arr, miss, T()) !== -1) bad++;
    }
    ok(bad === 0, `${a.name}: ${bad} wrong answers`);
  }
  for (const a of byDomain('pairsum')) {
    let bad = 0;
    for (let k = 0; k < 400; k++) {
      const n = randInt(rng, 60);
      const arr = Array.from({ length: n }, () => randInt(rng, 100)).sort((x, y) => x - y);
      const target = randInt(rng, 200);
      let exists = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (arr[i] + arr[j] === target) exists = true;
      const r = a.run(arr, target, T());
      if (exists !== !!r || (r && (r[0] === r[1] || arr[r[0]] + arr[r[1]] !== target))) bad++;
    }
    ok(bad === 0, `${a.name}: ${bad} wrong answers`);
  }
}

{ // graphs
  const refBfs = (g, s) => { const seen = new Set([s]), q = [s]; for (let h = 0; h < q.length; h++) for (const [v] of g.adj[q[h]]) if (!seen.has(v)) { seen.add(v); q.push(v); } return q; };
  const refDfs = (g, s) => { const seen = new Set(), out = []; const go = (u) => { seen.add(u); out.push(u); for (const [v] of g.adj[u]) if (!seen.has(v)) go(v); }; go(s); return out; };
  let bad = { bfs: 0, dfs: 0, dijkstra: 0, bellmanFord: 0, kahn: 0, kruskal: 0, prim: 0, conn: 0 };
  for (let k = 0; k < 200; k++) {
    const n = 2 + randInt(rng, 60);
    const g = randomGraph(n, n + randInt(rng, 3 * n), rng);
    if (ALGOS.bfs.run(g, 0, T()).join() !== refBfs(g, 0).join()) bad.bfs++;
    const hd = hopDist(g, 0), ord = ALGOS.bfs.run(g, 0, T());
    if (ord.some((v, i) => i && hd[v] < hd[ord[i - 1]])) bad.bfs++;
    if (ALGOS.dfs.run(g, 0, T()).join() !== refDfs(g, 0).join()) bad.dfs++;
    const ref = refDist(g, 0);
    if (ALGOS.dijkstra.run(g, 0, T()).dist.join() !== ref.join()) bad.dijkstra++;
    if (ALGOS.bellmanFord.run(g, 0, T()).join() !== ref.join()) bad.bellmanFord++;
    const best = refMst(g);
    for (const id of ['kruskal', 'prim']) {
      const r = runGraph(ALGOS[id], { g }, T());
      if (r.weight !== best || r.tree.length !== n - 1) bad[id]++;
    }
    // directed graphs with negative edges (no negative cycles: DAG) for Bellman–Ford
    const dag = randomDag(n, 2 * n, rng);
    const neg = makeGraph(n, dag.edges.map(([u, v]) => [u, v, randInt(rng, 20) - 6]), true);
    if (ALGOS.bellmanFord.run(neg, 0, T()).join() !== refDist(neg, 0).join()) bad.bellmanFord++;
    // topological order
    const order = ALGOS.kahn.run(dag, T());
    const pos = new Map(order.map((v, i) => [v, i]));
    if (order.length !== n || dag.edges.some(([u, v]) => pos.get(u) > pos.get(v))) bad.kahn++;
    const cyc = makeGraph(n, [...dag.edges, [dag.edges[0][1], dag.edges[0][0], 1]], true);
    if (ALGOS.kahn.run(cyc, T()).length === n) bad.kahn++;
    // connectivity
    const ops = connOps(n, rng, n);
    const adj = Array.from({ length: n }, () => []);
    const expect = [];
    for (const [op, a, b] of ops) {
      if (op === 'u') { adj[a].push(b); adj[b].push(a); continue; }
      const seen = new Set([a]), q = [a];
      for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (!seen.has(v)) { seen.add(v); q.push(v); }
      expect.push(seen.has(b));
    }
    for (const id of ['unionFind', 'quickFind', 'bfsPerQuery']) if (ALGOS[id].run(n, ops, T()).join() !== expect.join()) bad.conn++;
  }
  for (const [k, v] of Object.entries(bad)) ok(v === 0, `graph ${k}: ${v} wrong results`);
  // Dijkstra really is fooled by the negative-edge experiment, Bellman–Ford is not
  const x = DOMAINS.graph.interrogate(ALGOS.dijkstra, 'negative');
  ok(x.cls === 'wrong', 'Dijkstra should give wrong distances with a negative edge');
}

{ // knapsack
  const ref01 = (items, W) => { let best = 0; for (let m = 0; m < 1 << items.length; m++) { let w = 0, v = 0; items.forEach((it, i) => { if (m & (1 << i)) { w += it.w; v += it.v; } }); if (w <= W) best = Math.max(best, v); } return best; };
  const refUnb = (items, W) => { const d = new Array(W + 1).fill(0); for (let c = 1; c <= W; c++) for (const it of items) if (it.w <= c) d[c] = Math.max(d[c], d[c - it.w] + it.v); return d[W]; };
  const feasible = (items, W, r, once) => r.picks.every((p) => p >= 0 && (!once || p <= 1)) && r.picks.reduce((s, p, i) => s + p * items[i].w, 0) <= W && r.picks.reduce((s, p, i) => s + p * items[i].v, 0) === r.value;
  let bad = { knap01: 0, knapBrute: 0, knapUnbounded: 0, knapGreedy: 0 };
  for (let k = 0; k < 300; k++) {
    const items = Array.from({ length: 1 + randInt(rng, 9) }, () => ({ w: 1 + randInt(rng, 12), v: 1 + randInt(rng, 30) }));
    const W = randInt(rng, 40);
    const best = ref01(items, W);
    for (const id of ['knap01', 'knapBrute']) { const r = ALGOS[id].run(items, W, T()); if (r.value !== best || !feasible(items, W, r, true)) bad[id]++; }
    const u = ALGOS.knapUnbounded.run(items, W, T());
    if (u.value !== refUnb(items, W) || !feasible(items, W, u, false)) bad.knapUnbounded++;
    const gr = ALGOS.knapGreedy.run(items, W, T());
    if (gr.value > best || !feasible(items, W, gr, true)) bad.knapGreedy++;
  }
  for (const [k, v] of Object.entries(bad)) ok(v === 0, `${k}: ${v} wrong results`);
}

{ // two-string DP
  const memo2 = (f) => (a, b) => { const m = new Map(); const go = (i, j) => { const key = i * 1000 + j; if (!m.has(key)) m.set(key, f(go, a, b, i, j)); return m.get(key); }; return go(a.length, b.length); };
  const refEdit = memo2((go, a, b, i, j) => (i === 0 ? j : j === 0 ? i : Math.min(go(i - 1, j) + 1, go(i, j - 1) + 1, go(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1))));
  const refLcs = memo2((go, a, b, i, j) => (i === 0 || j === 0 ? 0 : a[i - 1] === b[j - 1] ? go(i - 1, j - 1) + 1 : Math.max(go(i - 1, j), go(i, j - 1))));
  const refSub = (a, b) => { let best = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j <= a.length; j++) if (b.includes(a.slice(i, j))) best = Math.max(best, j - i); return best; };
  const refHam = (a, b) => (a.length !== b.length ? null : [...a].filter((c, i) => c !== b[i]).length);
  const str = (n) => Array.from({ length: n }, () => 'abc'[randInt(rng, 3)]).join('');
  // optimal string alignment: Levenshtein's recurrence plus an adjacent transposition
  const refOsa = memo2((go, a, b, i, j) => {
    if (i === 0) return j;
    if (j === 0) return i;
    let best = Math.min(go(i - 1, j) + 1, go(i, j - 1) + 1, go(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, go(i - 2, j - 2) + 1);
    return best;
  });
  let bad = { edit: 0, lcs: 0, lcsubstr: 0, hamming: 0, damerau: 0, indel: 0 };
  for (let k = 0; k < 400; k++) {
    const a = str(randInt(rng, 12)), b = k % 3 ? str(randInt(rng, 12)) : str(a.length);
    const osa = ALGOS.damerau.run(a, b, T());
    if (osa !== refOsa(a, b) || osa > refEdit(a, b)) bad.damerau++;
    if (ALGOS.indel.run(a, b, T()) !== a.length + b.length - 2 * refLcs(a, b)) bad.indel++;
    if (ALGOS.edit.run(a, b, T()) !== refEdit(a, b)) bad.edit++;
    if (ALGOS.lcs.run(a, b, T()) !== refLcs(a, b)) bad.lcs++;
    if (ALGOS.lcsubstr.run(a, b, T()) !== refSub(a, b)) bad.lcsubstr++;
    if (ALGOS.hamming.run(a, b, T()) !== refHam(a, b)) bad.hamming++;
  }
  for (const [k, v] of Object.entries(bad)) ok(v === 0, `${k}: ${v} wrong results`);
  ok(ALGOS.damerau.run('ca', 'ac', T()) === 1 && ALGOS.edit.run('ca', 'ac', T()) === 2 && ALGOS.indel.run('ca', 'ac', T()) === 2, 'a swapped pair should cost Damerau 1, Levenshtein 2, indel 2');
}

{ // pattern search vs indexOf
  const refAll = (text, pat) => { const out = []; for (let i = text.indexOf(pat); i !== -1; i = text.indexOf(pat, i + 1)) out.push(i); return out; };
  for (const a of byDomain('string')) {
    let bad = 0;
    for (let k = 0; k < 500; k++) {
      const al = ['ab', 'abc', 'abcdefghij'][k % 3];
      const text = Array.from({ length: randInt(rng, 80) }, () => al[randInt(rng, al.length)]).join('');
      const pat = k % 2 && text.length > 3 ? text.slice(randInt(rng, text.length - 3), undefined).slice(0, 1 + randInt(rng, 5)) : Array.from({ length: 1 + randInt(rng, 4) }, () => al[randInt(rng, al.length)]).join('');
      if (a.run(text, pat, T()).join() !== refAll(text, pat).join()) bad++;
      if (a.id === 'rabinKarp' && a.run(text, pat, T(), { mod: 7 }).join() !== refAll(text, pat).join()) bad++; // forced collisions
    }
    ok(bad === 0, `${a.name}: ${bad} wrong match lists`);
  }
}

{ // caches vs straightforward reference simulations
  const sim = (reqs, k, pick) => {
    const items = []; let hits = 0;
    reqs.forEach((x, time) => {
      const e = items.find((it) => it.x === x);
      if (e) { hits++; e.last = time; e.count++; return; }
      if (items.length === k) items.splice(items.indexOf(pick(items)), 1);
      items.push({ x, last: time, first: time, count: 1 });
    });
    return hits;
  };
  const minBy = (f) => (items) => items.reduce((a, b) => (f(b) < f(a) ? b : a));
  const refs = {
    lru: minBy((it) => it.last),
    fifo: minBy((it) => it.first),
    lfu: minBy((it) => it.count * 1e6 + it.last),
    mru: minBy((it) => -it.last),
    lifo: minBy((it) => -it.first),
  };
  for (const [id, pick] of Object.entries(refs)) {
    let bad = 0;
    for (let k = 0; k < 300; k++) {
      const reqs = Array.from({ length: randInt(rng, 80) }, () => randInt(rng, 8));
      const cap = 1 + randInt(rng, 5);
      if (ALGOS[id].run(reqs, cap, T()).hits !== sim(reqs, cap, pick)) bad++;
    }
    ok(bad === 0, `${ALGOS[id].name}: ${bad} hit counts differ from the reference`);
  }
  { // CLOCK vs a plain second-chance simulation: fixed slots, a hand, one bit per slot (clear on load, set on hit)
    const clockRef = (reqs, k) => {
      const slots = new Array(k).fill(null), bit = new Array(k).fill(0);
      let hand = 0, loaded = 0, hits = 0;
      const out = [];
      for (const x of reqs) {
        const at = slots.indexOf(x);
        if (at >= 0) { hits++; bit[at] = 1; continue; }
        if (loaded < k) { slots[loaded] = x; bit[loaded++] = 0; continue; }
        while (bit[hand]) { bit[hand] = 0; hand = (hand + 1) % k; }
        out.push(slots[hand]);
        slots[hand] = x; bit[hand] = 0; hand = (hand + 1) % k;
      }
      return { hits, out };
    };
    let bad = 0;
    for (let k = 0; k < 400; k++) {
      const reqs = Array.from({ length: randInt(rng, 120) }, () => randInt(rng, 9));
      const cap = 1 + randInt(rng, 5);
      const r = ALGOS.clock.run(reqs, cap, T()), ref = clockRef(reqs, cap);
      if (r.hits !== ref.hits || r.evictions.join() !== ref.out.join()) bad++;
    }
    ok(bad === 0, `${ALGOS.clock.name}: ${bad} runs differ from the reference`);
  }
  // containers
  let bad = 0;
  for (let k = 0; k < 300; k++) {
    const ops = []; const st = [], qu = [], pq = [];
    const exp = { stack: [], queue: [], priorityQueue: [] };
    for (let i = 0; i < 40; i++) {
      if (rng() < 0.6) { const x = randInt(rng, 50); ops.push(['push', x]); st.push(x); qu.push(x); pq.push(x); } else {
        ops.push(['pop']);
        if (st.length) { exp.stack.push(st.pop()); exp.queue.push(qu.shift()); pq.sort((a, b) => a - b); exp.priorityQueue.push(pq.shift()); }
      }
    }
    for (const id of ['stack', 'queue', 'priorityQueue']) if (ALGOS[id].run(ops, T()).join() !== exp[id].join()) bad++;
  }
  ok(bad === 0, `containers: ${bad} wrong pop orders`);
}

// ------------------------------------------------------------ evidence claims
section('2. evidence claims (re-measured) and growth bands');
const BANDS = [1.25, 1.7, 2.07, 2.8, 6];
for (const a of Object.values(ALGOS)) {
  const claimed = FACTS[a.id];
  ok(!!claimed, `${a.id}: no facts recorded`);
  if (!claimed) continue;
  const measured = measureAll(a);
  for (const k of new Set([...Object.keys(claimed), ...Object.keys(measured)])) {
    ok(claimed[k] === measured[k], `${a.name}: ${k} claimed ${claimed[k]} but measured ${measured[k]}`);
  }
  const r = DOMAINS[a.domain].timing(a).ratio;
  const margin = Math.min(...BANDS.map((b) => Math.abs(r - b) / b));
  ok(margin > 0.02, `${a.name}: growth ratio ${r.toFixed(3)} is within 2% of a band edge`);
}
// textbook cross-checks on the claims themselves
const want = {
  stable: ['bubble', 'insertion', 'merge', 'counting', 'radix', 'timsort', 'binsertion', 'cocktail', 'gnome'],
  unstable: ['selection', 'quick', 'heap', 'shell', 'doubleSelection', 'quickHoare'],
  n2: ['bubble', 'insertion', 'selection', 'brutePairs', 'bellmanFord', 'quickFind', 'bfsPerQuery', 'binsertion', 'cocktail', 'gnome', 'doubleSelection', 'damerau', 'indel'],
  nlogn: ['merge', 'quick', 'heap', 'timsort', 'dijkstra', 'prim', 'kruskal', 'binaryPairs', 'knapGreedy', 'priorityQueue', 'quickHoare'],
  linear: ['counting', 'radix', 'linear', 'twoPointer', 'hashPairs', 'bfs', 'dfs', 'kahn', 'unionFind', 'kmp', 'rabinKarp', 'stack', 'queue', 'boyerMoore', 'zalgo', 'clock', 'lifo'],
  log: ['binary', 'exponential', 'interpolation', 'ternary', 'fibonacci'],
};
want.stable.forEach((id) => ok(FACTS[id]['fp:stable'] === true && ALGOS[id].cx.stable === 'yes', `${id} should be stable`));
want.unstable.forEach((id) => ok(FACTS[id]['fp:stable'] === false && ALGOS[id].cx.stable === 'no', `${id} should be unstable`));
want.n2.forEach((id) => ok(FACTS[id].growth === 'n2', `${id} should measure quadratic`));
want.nlogn.forEach((id) => ok(FACTS[id].growth === 'nlogn', `${id} should measure n log n`));
want.linear.forEach((id) => ok(FACTS[id].growth === 'n', `${id} should measure linear`));
want.log.forEach((id) => ok(FACTS[id].growth === 'log', `${id} should measure logarithmic`));
ok(FACTS.jump.growth === 'sqrt', 'jump search should measure √n');
ok(FACTS.knapBrute.growth === 'exp', 'brute-force knapsack should measure exponential');
['bubble', 'insertion', 'timsort'].forEach((id) => ok(FACTS[id]['fp:adaptive'], `${id} should be adaptive`));
['selection', 'merge', 'quick', 'heap'].forEach((id) => ok(!FACTS[id]['fp:adaptive'], `${id} should not be adaptive`));
ok(FACTS.quick['x:equal'] === 'n2', 'Lomuto quicksort should go quadratic on all-equal keys');
ok(FACTS.merge.depth === 'log' && FACTS.quick.depth === 'log' && FACTS.dfs.depth === 'n', 'recursion depth classes');
ok(FACTS.merge.space === 'n' && FACTS.heap.space === '1' && FACTS.edit.space === 'n2', 'space classes');
// the look-alikes: what tells each one from its nearest relative
['binsertion', 'cocktail', 'gnome'].forEach((id) => ok(FACTS[id]['fp:adaptive'], `${id} should be adaptive`));
ok(FACTS.binsertion['x:sorted'] === 'nlogn' && FACTS.insertion['x:sorted'] === 'n', 'binary insertion pays n log n comparisons on sorted input; insertion sort is linear');
ok(FACTS.cocktail['x:turtle'] === 'n' && FACTS.bubble['x:turtle'] === 'n2', 'a turtle costs cocktail sort one sweep and bubble sort n passes');
ok(FACTS.gnome['x:looks'] === 'two looks per move' && FACTS.insertion['x:looks'] === 'one look per move', 'gnome sort compares twice per swap, insertion sort once');
ok(FACTS.quickHoare['x:equal'] === 'nlogn' && FACTS.quickHoare.depth === 'log', 'Hoare partition should stay n log n (and log deep) on all-equal keys');
ok(FACTS.ternary['x:first'] === 'off-centre' && FACTS.binary['x:first'] === 'the middle' && FACTS.fibonacci['x:grow'] === 'same slot' && FACTS.ternary['x:grow'] === 'moved', 'first-probe positions of binary / ternary / Fibonacci search');
ok(FACTS.boyerMoore['x:baaa'] === 'steady' && FACTS.horspool['x:baaa'] === 'grinds', 'the good-suffix rule should rescue Boyer–Moore on "baa…a"');
ok(FACTS.zalgo['fp:backtracks'] === false && FACTS.zalgo['x:aaab'] === 'steady' && FACTS.zalgo['x:everywhere'] === 'steady', 'the Z-algorithm should be linear and never back up');
ok(FACTS.clock['x:order'] === 'A' && FACTS.lru['x:order'] === 'D', 'CLOCK forgets the order of use; LRU does not');
ok(FACTS.damerau['x:swaps'] === 'tiny' && FACTS.edit['x:swaps'] === 'partial' && FACTS.indel['x:scattered'] === 'partial', 'swap and substitution tests for the edit-distance family');

// ------------------------------------------------------------ cases
section('3. case files');
for (const c of CASES) {
  const culprits = c.culprits ?? [c.culprit];
  for (const id of [...culprits, ...c.suspects, ...c.lookalikes.map((l) => l.id)]) ok(!!ALGOS[id], `${c.id}: unknown algorithm ${id}`);
  culprits.forEach((id) => ok(c.suspects.includes(id), `${c.id}: culprit ${id} is not a suspect`));
  const dom = ALGOS[culprits[0]].domain;
  c.suspects.forEach((id) => ok(ALGOS[id].domain === dom, `${c.id}: suspect ${id} is from another domain`));
  // every name and alias must point to exactly one suspect
  const seen = new Map();
  for (const id of c.suspects) for (const n of [ALGOS[id].name, ...ALGOS[id].aliases, ...(c.names?.[id] ? [c.names[id]] : [])]) {
    const k = norm(n);
    ok(!seen.has(k) || seen.get(k) === id, `${c.id}: alias "${n}" is ambiguous (${seen.get(k)} / ${id})`);
    seen.set(k, id);
  }
  for (const culprit of culprits) {
    if (c.rank === 'commissioner') ok(c.witness?.truths.length >= 2 && c.witness?.herrings.length >= 2, `${c.id}: needs 2+ true lines and 2+ red herrings`);
    else ok(ALGOS[culprit].witness.length >= 3, `${c.id}: ${culprit} needs 3+ witness statements`);
    // all six clues together can strike off every other suspect
    for (const s of c.suspects) if (s !== culprit) ok(contradictions(FACTS[s], FACTS[culprit]).length > 0, `${c.id}: nothing in the evidence separates ${s} from ${culprit}`);
    // footage renders, a few times
    for (let k = 0; k < 15; k++) {
      const f = DOMAINS[dom].footage(ALGOS[culprit], makeRng(100 + k), labOpts(c));
      ok(f.frames.length > 3 && f.frames.length <= 260, `${c.id}: footage has ${f.frames.length} frames`);
      const last = f.frames[f.frames.length - 1];
      if (dom === 'sort') ok(last.a.every((x, i) => !i || last.a[i - 1] <= x), `${c.id}: footage does not end sorted`);
    }
  }
}
for (const rank of ['rookie', 'detective', 'chief']) ok(CASES.filter((c) => c.rank === rank).length >= 6, `${rank}: too few cases`);
ok(RANKS.map((r) => r.id).join() === 'rookie,detective,chief,commissioner,mixed' && RANKS.find((r) => r.id === 'commissioner').mult === 4, 'desks: rookie, detective, chief, commissioner (×4), mixed');
ok(casesForRank('mixed').length === CASES.length, 'the mixed desk should deal every case');
const ids = CASES.map((c) => c.id);
ok(new Set(ids).size === ids.length, 'case ids must be unique');

// ------------------------------------------------------------ commissioner desk
section('4. commissioner desk: look-alikes, red herrings, no single telling clue');
ok(HARD.length >= 10 && HARD.length <= 12, `commissioner: ${HARD.length} cases (want 10–12)`);
const STOP = new Set(['the', 'a', 'an', 'of', 'on', 'in', 'at', 'to', 'and', 'for']);
const words = (str) => str.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
/** Smallest set of fact-bearing clues that strikes every other suspect (null if none does). */
function minCover(units, others) {
  for (let size = 1; size <= units.length; size++) {
    let found = null;
    const rec = (start, pick) => {
      if (found) return;
      if (pick.length === size) { if (new Set(pick.flatMap((u) => u.strikes)).size === others.length) found = pick; return; }
      for (let i = start; i < units.length; i++) rec(i + 1, [...pick, units[i]]);
    };
    rec(0, []);
    if (found) return found;
  }
  return null;
}
const covers = [];
for (const c of HARD) {
  const culprit = c.culprit;
  ok(!!culprit && !c.culprits, `${c.id}: needs one fixed culprit`);
  ok(c.suspects.includes(culprit), `${c.id}: the culprit is not in the line-up`);
  ok(c.suspects.length >= 6 && c.suspects.length <= 8 && new Set(c.suspects).size === c.suspects.length, `${c.id}: line-up of ${c.suspects.length} (want 6–8 distinct suspects)`);
  const a = ALGOS[culprit], d = DOMAINS[a.domain], F = FACTS[culprit];
  const others = c.suspects.filter((s) => s !== culprit);
  // experiments: known ids, pickable with one digit, and not a repeat of the timing lab
  const exps = experimentsFor(c, d);
  ok(exps.every(Boolean), `${c.id}: unknown experiment in ${c.experiments}`);
  ok(exps.length >= 3 && exps.length <= 9, `${c.id}: ${exps.length} experiments (want 3–9)`);
  if (c.timing) {
    ok(a.domain === 'sort' && allExperiments(d).some((x) => x.id === c.timing), `${c.id}: timing shape "${c.timing}" is not a sort input shape`);
    ok(!exps.some((x) => x?.id === c.timing), `${c.id}: experiment "${c.timing}" would repeat the timing lab`);
  }
  // what the game actually shows for this case is exactly what facts.js claims
  for (const [k, v] of Object.entries(c.shown)) ok(F[k] === v, `${c.id}: the board would show ${k} = ${v}, facts.js says ${F[k]}`);
  // the full evidence leaves only the culprit; no single clue does
  const units = clueUnits(c, d, F).map((u) => {
    const facts = Object.fromEntries(u.keys.map((k) => [k, F[k]]));
    ok(u.keys.length > 0 && u.keys.every((k) => k in c.shown), `${c.id}: ${u.label} reveals facts the game never shows (${u.keys})`);
    return { ...u, strikes: others.filter((s) => contradictions(FACTS[s], facts).length) };
  });
  for (const s of others) ok(units.some((u) => u.strikes.includes(s)), `${c.id}: no clue on offer strikes ${s}`);
  for (const u of units) ok(u.strikes.length < others.length, `${c.id}: the ${u.label} alone strikes every other suspect`);
  const cover = minCover(units, others);
  ok(cover && cover.length >= 2, `${c.id}: solvable with ${cover ? cover.length : 'no'} fact-bearing clue(s)`);
  covers.push({ c, cover });
  // the witness: two honest pools; a red herring is true of the culprit and of at least one other suspect in the line-up
  const lines = [...c.witness.truths, ...c.witness.herrings.map((h) => h.text)];
  ok(new Set(lines).size === lines.length, `${c.id}: duplicate witness lines`);
  for (const h of c.witness.herrings) {
    ok(h.text && h.why && Array.isArray(h.alsoTrueOf) && h.alsoTrueOf.length >= 1, `${c.id}: red herring "${h.text}" needs text, why and alsoTrueOf`);
    for (const s of h.alsoTrueOf) ok(c.suspects.includes(s) && s !== culprit, `${c.id}: red herring "${h.text}" points at ${s}, who is not another suspect in the line-up`);
    for (const [k, v] of Object.entries(h.facts ?? {})) {
      for (const s of [culprit, ...h.alsoTrueOf]) ok(FACTS[s]?.[k] === v, `${c.id}: red herring "${h.text}" claims ${k} = ${v}, but ${s} measures ${FACTS[s]?.[k]}`);
    }
  }
  ok(c.witness.herrings.some((h) => h.facts), `${c.id}: at least one red herring should rest on measured facts`);
  // look-alikes shown in the report are suspects, and each can be struck off
  for (const l of c.lookalikes) ok(others.includes(l.id) && l.why, `${c.id}: look-alike ${l.id} is not another suspect`);
  // titles: no suspect's name or alias, in whole or in part
  const title = words(c.title).filter((w) => !STOP.has(w));
  for (const s of c.suspects) for (const n of [ALGOS[s].name, ...ALGOS[s].aliases, ...(c.names?.[s] ? [c.names[s]] : [])]) {
    const hit = words(n).filter((w) => !STOP.has(w) && title.includes(w));
    ok(hit.length === 0, `${c.id}: title "${c.title}" contains "${hit}" from ${s}'s name "${n}"`);
    ok(norm(n).length < 4 || !norm(c.title).includes(norm(n)), `${c.id}: title "${c.title}" contains the name "${n}"`);
  }
}
ok(new Set(HARD.map((c) => c.title)).size === HARD.length, 'commissioner titles must be unique');
ok(covers.some(({ cover }) => cover && cover.length >= 3), 'at least one commissioner case should need three fact-bearing clues');
for (const { c, cover } of covers) console.log(`  ${c.id.padEnd(18)} ${ALGOS[c.culprit].name.padEnd(30)} needs ${cover ? cover.length : '∞'}: ${cover ? cover.map((u) => u.id).join(' + ') : '—'}`);
// no clue should hold up the main thread
console.log(`  slowest clues: ${[...clueMs].sort((x, y) => y.ms - x.ms).slice(0, 8).map((m) => `${m.c} ${m.label} ${m.ms.toFixed(0)} ms`).join(' · ')}`);
for (const m of clueMs) ok(m.ms < 400, `${m.c}: ${m.label} took ${m.ms.toFixed(0)} ms (limit 400)`);

console.log(`\n${checks} checks, ${failures} failed`);
console.log(failures ? 'FAIL' : 'PASS');
process.exit(failures ? 1 : 0);
