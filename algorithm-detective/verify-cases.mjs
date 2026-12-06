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
 */
import { Tracer, makeRng, randInt, shuffleWith } from './engine/tracer.js';
import { ALGOS, norm } from './algos/registry.js';
import { FACTS } from './algos/facts.js';
import { CASES } from './cases.js';
import { DOMAINS, measureAll, contradictions } from './evidence/index.js';
import { randomGraph, randomDag, refDist, refMst, hopDist, connOps, runGraph } from './evidence/graph.js';
import { makeGraph } from './algos/graphs.js';

let failures = 0, checks = 0;
const fail = (msg) => { failures++; console.log(`  ✗ ${msg}`); };
const ok = (cond, msg) => { checks++; if (!cond) fail(msg); };
const section = (s) => console.log(`\n${s}`);
const T = () => new Tracer({ seed: randInt(Math.random, 1e9) });
const rng = makeRng(2024);
const byDomain = (d) => Object.values(ALGOS).filter((a) => a.domain === d);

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
  let bad = { edit: 0, lcs: 0, lcsubstr: 0, hamming: 0 };
  for (let k = 0; k < 400; k++) {
    const a = str(randInt(rng, 12)), b = k % 3 ? str(randInt(rng, 12)) : str(a.length);
    if (ALGOS.edit.run(a, b, T()) !== refEdit(a, b)) bad.edit++;
    if (ALGOS.lcs.run(a, b, T()) !== refLcs(a, b)) bad.lcs++;
    if (ALGOS.lcsubstr.run(a, b, T()) !== refSub(a, b)) bad.lcsubstr++;
    if (ALGOS.hamming.run(a, b, T()) !== refHam(a, b)) bad.hamming++;
  }
  for (const [k, v] of Object.entries(bad)) ok(v === 0, `${k}: ${v} wrong results`);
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
  stable: ['bubble', 'insertion', 'merge', 'counting', 'radix', 'timsort'],
  unstable: ['selection', 'quick', 'heap', 'shell'],
  n2: ['bubble', 'insertion', 'selection', 'brutePairs', 'bellmanFord', 'quickFind', 'bfsPerQuery'],
  nlogn: ['merge', 'quick', 'heap', 'timsort', 'dijkstra', 'prim', 'kruskal', 'binaryPairs', 'knapGreedy', 'priorityQueue'],
  linear: ['counting', 'radix', 'linear', 'twoPointer', 'hashPairs', 'bfs', 'dfs', 'kahn', 'unionFind', 'kmp', 'rabinKarp', 'stack', 'queue'],
  log: ['binary', 'exponential', 'interpolation'],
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
  for (const id of c.suspects) for (const n of [ALGOS[id].name, ...ALGOS[id].aliases]) {
    const k = norm(n);
    ok(!seen.has(k) || seen.get(k) === id, `${c.id}: alias "${n}" is ambiguous (${seen.get(k)} / ${id})`);
    seen.set(k, id);
  }
  for (const culprit of culprits) {
    ok(ALGOS[culprit].witness.length >= 3, `${c.id}: ${culprit} needs 3+ witness statements`);
    // all six clues together can strike off every other suspect
    for (const s of c.suspects) if (s !== culprit) ok(contradictions(FACTS[s], FACTS[culprit]).length > 0, `${c.id}: nothing in the evidence separates ${s} from ${culprit}`);
    // footage renders, a few times
    for (let k = 0; k < 15; k++) {
      const f = DOMAINS[dom].footage(ALGOS[culprit], makeRng(100 + k));
      ok(f.frames.length > 3 && f.frames.length <= 260, `${c.id}: footage has ${f.frames.length} frames`);
      const last = f.frames[f.frames.length - 1];
      if (dom === 'sort') ok(last.a.every((x, i) => !i || last.a[i - 1] <= x), `${c.id}: footage does not end sorted`);
    }
  }
}
for (const rank of ['rookie', 'detective', 'chief']) ok(CASES.filter((c) => c.rank === rank).length >= 6, `${rank}: too few cases`);
const ids = CASES.map((c) => c.id);
ok(new Set(ids).size === ids.length, 'case ids must be unique');

console.log(`\n${checks} checks, ${failures} failed`);
console.log(failures ? 'FAIL' : 'PASS');
process.exit(failures ? 1 : 0);
