import { Tracer, makeRng, randInt, shuffleWith } from '../engine/tracer.js';
import { fmt } from '../engine/classify.js';
import { makeGraph } from '../algos/graphs.js';
import { timingLab, memoryLab, memo } from './common.js';

const KINDS = [['visit', 'node visits'], ['edge', 'edge checks'], ['relax', 'relaxations'], ['heap', 'heap compares'], ['sort', 'sort compares'], ['find', 'find steps'], ['scan', 'relabels']];

// ---- generators ----

/** Random connected undirected graph with ~m edges, weights 1..maxW. */
export function randomGraph(n, m, rng, maxW = 20) {
  const seen = new Set();
  const edges = [];
  const add = (u, v) => {
    if (u === v) return false;
    const k = u < v ? `${u},${v}` : `${v},${u}`;
    if (seen.has(k)) return false;
    seen.add(k);
    edges.push([u, v, 1 + randInt(rng, maxW)]);
    return true;
  };
  const perm = shuffleWith(rng, Array.from({ length: n }, (_, i) => i));
  for (let i = 1; i < n; i++) add(perm[i], perm[randInt(rng, i)]);
  let guard = 0;
  while (edges.length < m && guard++ < m * 20) add(randInt(rng, n), randInt(rng, n));
  return makeGraph(n, edges, false);
}

/** Random DAG: edges only go from lower to higher position in a hidden order. */
export function randomDag(n, m, rng) {
  const order = shuffleWith(rng, Array.from({ length: n }, (_, i) => i));
  const seen = new Set();
  const edges = [];
  for (let i = 1; i < n; i++) { const j = randInt(rng, i); edges.push([order[j], order[i], 1]); seen.add(`${j},${i}`); }
  let guard = 0;
  while (edges.length < m && guard++ < m * 20) {
    let i = randInt(rng, n), j = randInt(rng, n);
    if (i === j) continue;
    if (i > j) [i, j] = [j, i];
    if (seen.has(`${i},${j}`)) continue;
    seen.add(`${i},${j}`);
    edges.push([order[i], order[j], 1]);
  }
  return makeGraph(n, edges, true);
}

/** Connectivity workload: each union is followed by a query. */
export function connOps(n, rng, unions = n) {
  const ops = [];
  for (let i = 0; i < unions; i++) {
    ops.push(['u', randInt(rng, n), randInt(rng, n)]);
    ops.push(['q', randInt(rng, n), randInt(rng, n)]);
  }
  return ops;
}

const reweigh = (g, rng) => makeGraph(g.n, g.edges.map(([u, v]) => [u, v, 1 + randInt(rng, 20)]), g.directed);

/** Reference shortest paths (plain Bellman–Ford, uninstrumented). */
export function refDist(g, s) {
  const d = new Array(g.n).fill(Infinity); d[s] = 0;
  for (let r = 1; r < g.n; r++) {
    let ch = false;
    for (const [u, v, w] of g.edges) {
      if (d[u] + w < d[v]) { d[v] = d[u] + w; ch = true; }
      if (!g.directed && d[v] + w < d[u]) { d[u] = d[v] + w; ch = true; }
    }
    if (!ch) break;
  }
  return d;
}
export function hopDist(g, s) {
  const d = new Array(g.n).fill(Infinity); d[s] = 0;
  const q = [s];
  for (let h = 0; h < q.length; h++) for (const [v] of g.adj[q[h]]) if (d[v] === Infinity) { d[v] = d[q[h]] + 1; q.push(v); }
  return d;
}
/** Reference MST / spanning-forest weight (simple Kruskal). */
export function refMst(g) {
  const p = Array.from({ length: g.n }, (_, i) => i);
  const f = (x) => (p[x] === x ? x : (p[x] = f(p[x])));
  let w = 0;
  for (const [u, v, c] of [...g.edges].sort((a, b) => a[2] - b[2])) { const a = f(u), b = f(v); if (a !== b) { p[a] = b; w += c; } }
  return w;
}

// ---- adapters: every graph algorithm through one interface ----

/**
 * Normalized run: returns { order?, dist?, tree?, answers? , reached }.
 * `kind` (registry) says what input the algorithm takes.
 */
export function runGraph(algo, input, t) {
  const { g, ops } = input;
  switch (algo.kind) {
    case 'trav': { const order = algo.run(g, 0, t); return { order, reached: order.length, primary: order.join() }; }
    case 'sp': {
      const r = algo.run(g, 0, t);
      const dist = Array.isArray(r) ? r : r.dist;
      return { dist, order: Array.isArray(r) ? null : r.order, reached: dist.filter((x) => x < Infinity).length, primary: dist.join() };
    }
    case 'mst': {
      const r = algo.run(g, t);
      const tree = Array.isArray(r) ? r : r.tree;
      const nodes = new Set(); tree.forEach((i) => { nodes.add(g.edges[i][0]); nodes.add(g.edges[i][1]); });
      return { tree, order: r.order, weight: tree.reduce((s, i) => s + g.edges[i][2], 0), reached: Math.max(nodes.size, 1), primary: [...tree].sort((a, b) => a - b).join() };
    }
    case 'topo': { const order = algo.run(g, t); return { order: null, topo: order, reached: order.length, primary: order.join() }; }
    case 'conn': { const answers = algo.run(g.n, ops ?? edgesToOps(g), t); return { answers, reached: g.n, primary: answers.join() }; }
    default: throw new Error(`unknown graph kind ${algo.kind}`);
  }
}
/** Connectivity algorithms on a plain graph: union every edge, then ask about pairs. */
function edgesToOps(g) {
  const ops = g.edges.map(([u, v]) => ['u', u, v]);
  for (let i = 0; i + 1 < g.n; i += 2) ops.push(['q', i, i + 1]);
  ops.push(['q', 0, g.n - 1]);
  return ops;
}

const BIG = { bellmanFord: [250, 500, 1000], quickFind: [500, 1000, 2000], bfsPerQuery: [250, 500, 1000] };
const sizesFor = (algo) => BIG[algo.id] ?? [1000, 2000, 4000];

function makerFor(algo) {
  if (algo.kind === 'topo') return (n, rng) => ({ g: randomDag(n, 3 * n, rng) });
  if (algo.kind === 'conn') return (n, rng) => ({ g: { n }, ops: connOps(n, rng) });
  return (n, rng) => ({ g: randomGraph(n, 3 * n, rng, 1000000) });
}
const exec = (algo) => (input, t) => runGraph(algo, input, t);

// ---- footage graphs: fixed positions, random edges ----

export const POS = [[8, 50], [26, 16], [26, 84], [48, 46], [66, 12], [70, 80], [90, 40], [48, 92]];
const NEAR = [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [1, 4], [3, 4], [3, 5], [2, 7], [7, 5], [3, 7], [4, 6], [5, 6], [4, 5], [3, 6], [1, 2]];

export function footageGraph(rng, directed = false) {
  const n = POS.length;
  const cand = shuffleWith(rng, NEAR);
  const p = Array.from({ length: n }, (_, i) => i);
  const f = (x) => (p[x] === x ? x : (p[x] = f(p[x])));
  const picked = [], rest = [];
  for (const [u, v] of cand) { const a = f(u), b = f(v); if (a !== b) { p[a] = b; picked.push([u, v]); } else rest.push([u, v]); }
  picked.push(...rest.slice(0, 4));
  const edges = picked.map(([u, v]) => {
    // DAG footage: always point rightwards
    const [a, b] = directed && (POS[u][0] > POS[v][0] || (POS[u][0] === POS[v][0] && POS[u][1] > POS[v][1])) ? [v, u] : [u, v];
    return [a, b, 1 + randInt(rng, 9)];
  });
  return makeGraph(n, edges, directed);
}

export const graphDomain = {
  id: 'graph',
  unit: 'node visits + edge checks (+ heap / sort / find steps)',

  footage(algo, rng) {
    const t = new Tracer({ record: true, maxFrames: 200 });
    if (algo.kind === 'conn') {
      const ops = [];
      for (let i = 0; i < 6; i++) {
        const [u, v] = NEAR[randInt(rng, NEAR.length)];
        ops.push(['u', u, v]);
        if (i % 2) ops.push(['q', randInt(rng, 8), randInt(rng, 8)]);
      }
      ops.push(['q', 0, 6]);
      algo.run(8, ops, t);
      return { kind: 'graph', pos: POS, edges: [], frames: t.frames, directed: false, conn: true };
    }
    const g = footageGraph(rng, algo.kind === 'topo');
    runGraph(algo, { g }, t);
    return { kind: 'graph', pos: POS, edges: g.edges, frames: t.frames, directed: g.directed, weighted: algo.kind === 'sp' || algo.kind === 'mst' };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({
      ...timingLab({ exec: exec(algo), make: makerFor(algo), sizes: sizesFor(algo), kinds: KINDS, sizeLabel: algo.kind === 'conn' ? 'nodes (n unions + n queries)' : 'nodes (3 edges per node)' }),
    }));
  },

  memory(algo) {
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: exec(algo), make: makerFor(algo), sizes: sizesFor(algo), sizeLabel: 'nodes' }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const make = makerFor(algo);
      const input = make(300, makeRng(42));
      const t = new Tracer({ seed: 1 });
      const r = runGraph(algo, input, t);
      const r2 = runGraph(algo, algo.kind === 'conn' ? input : { g: reweigh(input.g, makeRng(43)) }, new Tracer({ seed: 1 }));
      const usesW = r.primary !== r2.primary;
      let layered = null, layeredDetail = 'produces no visiting order';
      if (r.order) {
        const hd = hopDist(input.g, 0);
        let breaks = 0;
        for (let i = 1; i < r.order.length; i++) if (hd[r.order[i]] < hd[r.order[i - 1]]) breaks++;
        layered = breaks === 0;
        layeredDetail = layered ? 'every node 1 hop away came before any 2 hops away, and so on' : `went back to a nearer layer ${breaks} times`;
      }
      return [
        { id: 'weights', label: 'Cares about weights', value: usesW, yes: 'WEIGHTED', no: 'IGNORES WEIGHTS', detail: usesW ? 're-weighting the edges changed the result' : 're-weighting the edges changed nothing' },
        { id: 'recursive', label: 'Recursive', value: t.maxDepth > 1, yes: 'RECURSIVE', no: 'ITERATIVE', detail: t.maxDepth > 1 ? `call stack reached ${t.maxDepth}` : 'never called itself' },
        { id: 'heap', label: 'Priority queue', value: t.get('heap') > 0, yes: 'PRIORITY QUEUE', no: 'NO HEAP', detail: t.get('heap') ? `${fmt(t.get('heap'))} heap comparisons` : 'no heap in sight' },
        { id: 'sortsEdges', label: 'Sorts the edges', value: t.get('sort') > 0, yes: 'SORTS EDGES', no: 'NO SORTING', detail: t.get('sort') ? `${fmt(t.get('sort'))} edge-weight comparisons up front` : 'never sorted anything' },
        { id: 'layered', label: 'Visits in layers', value: layered, yes: 'LAYER BY LAYER', no: 'NOT LAYERED', detail: layeredDetail },
      ];
    });
  },

  experiments: [
    { id: 'negative', label: 'A negative edge weight', desc: 'one edge costs −5' },
    { id: 'cycle', label: 'Directed graph with a cycle', desc: 'a → b → c → a' },
    { id: 'disconnected', label: 'Two separate islands', desc: 'no edge between them' },
    { id: 'chain', label: 'One long chain', desc: '1,000 nodes in a line' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => EXP[id](algo));
  },
};

/** A small directed graph where trusting a settled node is wrong: 0→1 (2), 0→2 (5), 2→1 (−4), 1→3 (1). */
const NEG_DIRECTED = () => makeGraph(5, [[0, 1, 2], [0, 2, 5], [2, 1, -4], [1, 3, 1], [3, 4, 2], [0, 4, 9]], true);

const EXP = {
  negative(algo) {
    if (algo.kind === 'sp') {
      const g = NEG_DIRECTED();
      const r = runGraph(algo, { g }, new Tracer());
      const ref = refDist(g, 0);
      const ok = r.dist.every((d, i) => d === ref[i]);
      return { custom: [['its distances', r.dist.join(' ')], ['true distances', ref.join(' ')]], cls: ok ? 'correct' : 'wrong', verdict: ok ? 'distances still correct' : 'WRONG distances: it trusted a node too early' };
    }
    if (algo.kind === 'mst') {
      const g0 = randomGraph(40, 100, makeRng(8));
      const g = makeGraph(g0.n, g0.edges.map(([u, v, w], i) => [u, v, i % 7 === 0 ? -5 : w]), false);
      const r = runGraph(algo, { g }, new Tracer());
      const ok = r.weight === refMst(g);
      return { custom: [['tree weight', fmt(r.weight)], ['best possible', fmt(refMst(g))]], cls: ok ? 'correct' : 'wrong', verdict: ok ? 'still found the lightest tree' : 'tree is not the lightest' };
    }
    const g0 = algo.kind === 'topo' ? randomDag(40, 100, makeRng(8)) : randomGraph(40, 100, makeRng(8));
    const g = makeGraph(g0.n, g0.edges.map(([u, v, w], i) => [u, v, i % 7 === 0 ? -5 : w]), g0.directed);
    const a = runGraph(algo, { g: g0 }, new Tracer()), b = runGraph(algo, { g }, new Tracer());
    const same = a.primary === b.primary;
    return { custom: [['result changed?', same ? 'no' : 'yes']], cls: same ? 'ignores' : 'changed', verdict: same ? 'did not even notice: weights are ignored' : 'the result changed' };
  },
  cycle(algo) {
    // topological sort gets a DAG with a cycle a → b → c → a closed on top;
    // everyone else gets an ordinary graph full of cycles
    let g;
    if (algo.kind === 'topo') {
      const g0 = randomDag(30, 60, makeRng(5));
      g = makeGraph(30, [...g0.edges.filter((e) => !(e[0] < 3 && e[1] < 3)), [0, 1, 1], [1, 2, 1], [2, 0, 1]], true);
    } else g = randomGraph(30, 60, makeRng(5));
    const r = runGraph(algo, { g }, new Tracer());
    const stuck = r.reached < g.n;
    return { custom: [['nodes', fmt(g.n)], ['handled', fmt(r.reached)]], cls: stuck ? 'stuck' : 'finished', verdict: stuck ? `stalled: ${g.n - r.reached} nodes never got their turn` : 'went round the loops and finished' };
  },
  disconnected(algo) {
    const a = algo.kind === 'topo' ? randomDag(20, 40, makeRng(6)) : randomGraph(20, 40, makeRng(6));
    const b = algo.kind === 'topo' ? randomDag(20, 40, makeRng(7)) : randomGraph(20, 40, makeRng(7));
    const g = makeGraph(40, [...a.edges, ...b.edges.map(([u, v, w]) => [u + 20, v + 20, w])], a.directed);
    const r = runGraph(algo, { g }, new Tracer());
    const all = r.reached === g.n;
    return { custom: [['nodes', '40 (two islands of 20)'], ['covered', fmt(r.reached)]], cls: all ? 'all' : 'one island', verdict: all ? 'covered both islands' : 'never left the first island' };
  },
  chain(algo) {
    const n = 1000;
    const edges = Array.from({ length: n - 1 }, (_, i) => [i, i + 1, 1 + (i % 5)]);
    const g = makeGraph(n, edges, algo.kind === 'topo');
    const t = new Tracer();
    runGraph(algo, algo.kind === 'conn' ? { g, ops: [...edges.map(([u, v]) => ['u', u, v]), ['q', 0, n - 1]] } : { g }, t);
    const deep = t.maxDepth > 100;
    return { custom: [['chain length', fmt(n)], ['deepest call stack', fmt(t.maxDepth)]], cls: deep ? 'deep' : 'flat', verdict: deep ? 'the call stack went all the way down the chain' : 'no deep call stack' };
  },
};
