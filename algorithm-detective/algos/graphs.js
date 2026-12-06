/**
 * Instrumented graph algorithms. A graph is { n, directed, edges: [[u, v, w]], adj }
 * where adj[u] = [[v, w, edgeIndex]]. Ops: 'visit' (node processed), 'edge'
 * (edge examined), 'relax' (distance improved), 'heap' (priority-queue
 * comparison), 'sort' (edge-sorting comparison), 'find' (union-find step),
 * 'scan' (array relabel step).
 */

export function makeGraph(n, edges, directed = false) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([u, v, w], i) => {
    adj[u].push([v, w, i]);
    if (!directed) adj[v].push([u, w, i]);
  });
  return { n, directed, edges, adj };
}

/** Camera helper: node / edge states and labels, snapshotted into frames. */
function gview(t, g) {
  if (!t.record) return null;
  const node = new Array(g.n).fill(0);   // 0 unseen, 1 frontier, 2 done, 3 current
  const edge = new Array(g.edges.length).fill(0); // 0 idle, 1 looking, 2 used, 3 rejected
  const label = new Array(g.n).fill('');
  const order = new Array(g.n).fill(0);
  let seq = 0;
  return {
    node, edge, label,
    visit(u) { if (!order[u]) order[u] = ++seq; },
    snap(msg, side, hot = []) {
      t.snap({ node: [...node], edge: [...edge], label: [...label], order: [...order], hot, side, msg });
    },
  };
}

/** Binary min-heap whose comparisons are counted as 'heap' ops. Items are arrays; item[0] is the key. */
class Heap {
  constructor(t) { this.t = t; this.h = []; }
  get size() { return this.h.length; }
  less(i, j) { this.t.op('heap'); return this.h[i][0] < this.h[j][0]; }
  push(x) {
    const h = this.h;
    h.push(x); this.t.alloc(1);
    let i = h.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      [h[i], h[p]] = [h[p], h[i]]; i = p;
    }
  }
  pop() {
    const h = this.h;
    const top = h[0], last = h.pop();
    this.t.free(1);
    if (h.length) {
      h[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < h.length && this.less(l, m)) m = l;
        if (r < h.length && this.less(r, m)) m = r;
        if (m === i) break;
        [h[i], h[m]] = [h[m], h[i]]; i = m;
      }
    }
    return top;
  }
  items() { return [...this.h].sort((a, b) => a[0] - b[0]); }
}

export function bfs(g, s, t) {
  const V = gview(t, g);
  const seen = new Uint8Array(g.n); t.alloc(g.n);
  const q = [s]; let head = 0;
  seen[s] = 1; t.alloc(1);
  const order = [];
  if (V) { V.node[s] = 1; V.snap(`start at ${s}`, { title: 'queue', items: [s] }); }
  while (head < q.length) {
    const u = q[head++]; t.free(1);
    t.op('visit');
    order.push(u);
    if (V) { V.node[u] = 3; V.visit(u); V.snap(`dequeue ${u}`, { title: 'queue', items: q.slice(head) }); }
    for (const [v, , ei] of g.adj[u]) {
      t.op('edge');
      if (!seen[v]) {
        seen[v] = 1; q.push(v); t.alloc(1);
        if (V) { V.edge[ei] = 2; V.node[v] = 1; V.snap(`${v} joins the back of the queue`, { title: 'queue', items: q.slice(head) }, [v]); }
      } else if (V && V.edge[ei] === 0) { V.edge[ei] = 1; V.snap(`${v} already seen`, { title: 'queue', items: q.slice(head) }); V.edge[ei] = 0; }
    }
    if (V) V.node[u] = 2;
  }
  if (V) V.snap('every reachable node visited', { title: 'queue', items: [] });
  t.free(g.n);
  return order;
}

export function dfs(g, s, t) {
  const V = gview(t, g);
  const seen = new Uint8Array(g.n); t.alloc(g.n);
  const order = [];
  const path = [];
  function go(u) {
    t.enter();
    seen[u] = 1;
    t.op('visit');
    order.push(u);
    path.push(u);
    if (V) { V.node[u] = 3; V.visit(u); V.snap(`visit ${u}`, { title: 'call stack', items: [...path] }); }
    for (const [v, , ei] of g.adj[u]) {
      t.op('edge');
      if (!seen[v]) {
        if (V) { V.edge[ei] = 2; V.node[u] = 1; V.snap(`go deeper: ${u} → ${v}`, { title: 'call stack', items: [...path] }, [v]); }
        go(v);
        if (V) { V.node[u] = 3; V.snap(`back at ${u}`, { title: 'call stack', items: [...path] }); }
      }
    }
    if (V) V.node[u] = 2;
    path.pop();
    t.exit();
  }
  go(s);
  if (V) V.snap('dead end everywhere: done', { title: 'call stack', items: [] });
  t.free(g.n);
  return order;
}

/** Dijkstra with a binary heap (lazy deletion) and a settled set: settled nodes are final. */
export function dijkstra(g, s, t) {
  const V = gview(t, g);
  const dist = new Array(g.n).fill(Infinity); t.alloc(g.n);
  const done = new Uint8Array(g.n); t.alloc(g.n);
  const order = [];
  const pq = new Heap(t);
  dist[s] = 0; pq.push([0, s]);
  const side = () => ({ title: 'priority queue', items: pq.items().slice(0, 6).map(([d, v]) => `${v}:${d}`) });
  if (V) { V.label[s] = '0'; V.node[s] = 1; V.snap(`start at ${s}, distance 0`, side()); }
  while (pq.size) {
    const [d, u] = pq.pop();
    if (done[u]) continue;
    done[u] = 1;
    t.op('visit');
    order.push(u);
    if (V) { V.node[u] = 3; V.visit(u); V.snap(`settle ${u} at distance ${d} (closest unsettled)`, side()); }
    for (const [v, w, ei] of g.adj[u]) {
      t.op('edge');
      if (!done[v] && d + w < dist[v]) {
        dist[v] = d + w;
        t.op('relax');
        pq.push([dist[v], v]);
        if (V) { V.label[v] = String(dist[v]); V.node[v] = 1; V.edge[ei] = 1; V.snap(`relax ${u}→${v}: distance ${dist[v]}`, side(), [v]); V.edge[ei] = 0; }
      }
    }
    if (V) V.node[u] = 2;
  }
  if (V) V.snap('all distances final', side());
  t.free(2 * g.n);
  return { dist, order };
}

/** Bellman–Ford: the textbook V−1 rounds of relaxing every edge. */
export function bellmanFord(g, s, t) {
  const V = gview(t, g);
  const dist = new Array(g.n).fill(Infinity); t.alloc(g.n);
  dist[s] = 0;
  if (V) { V.label[s] = '0'; V.node[s] = 3; V.snap(`start at ${s}`, { title: 'round', items: ['0'] }); }
  const arcs = [];
  g.edges.forEach(([u, v, w], i) => { arcs.push([u, v, w, i]); if (!g.directed) arcs.push([v, u, w, i]); });
  for (let round = 1; round < g.n; round++) {
    for (const [u, v, w, ei] of arcs) {
      t.op('edge');
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        t.op('relax');
        if (V) { V.label[v] = String(dist[v]); V.node[v] = 1; V.edge[ei] = 1; V.snap(`round ${round}: relax ${u}→${v} to ${dist[v]}`, { title: 'round', items: [`${round} of ${g.n - 1}`] }, [v]); V.edge[ei] = 0; }
      }
    }
    if (V) V.snap(`round ${round} done: every edge checked again`, { title: 'round', items: [`${round} of ${g.n - 1}`] });
  }
  t.free(g.n);
  return dist;
}

/** Kahn's algorithm. Returns the order; it is shorter than n when there is a cycle. */
export function kahn(g, t) {
  const V = gview(t, g);
  const indeg = new Array(g.n).fill(0); t.alloc(g.n);
  for (const [, v] of g.edges) { indeg[v]++; t.op('edge'); }
  const q = []; let head = 0;
  for (let u = 0; u < g.n; u++) { t.op('visit'); if (!indeg[u]) { q.push(u); t.alloc(1); } }
  if (V) { q.forEach((u) => { V.node[u] = 1; }); g.edges.forEach((_, i) => { V.edge[i] = 0; }); for (let u = 0; u < g.n; u++) V.label[u] = `in ${indeg[u]}`; V.snap('count incoming edges; queue the nodes with none', { title: 'ready', items: [...q] }); }
  const order = [];
  while (head < q.length) {
    const u = q[head++]; t.free(1);
    order.push(u);
    if (V) { V.node[u] = 3; V.visit(u); V.snap(`output ${u}`, { title: 'ready', items: q.slice(head) }); }
    for (const [v, , ei] of g.adj[u]) {
      t.op('edge');
      if (--indeg[v] === 0) { q.push(v); t.alloc(1); if (V) V.node[v] = 1; }
      if (V) { V.edge[ei] = 3; V.label[v] = `in ${indeg[v]}`; V.snap(`remove ${u}→${v}: ${v} has ${indeg[v]} left`, { title: 'ready', items: q.slice(head) }, [v]); }
    }
    if (V) V.node[u] = 2;
  }
  if (V) V.snap(order.length === g.n ? 'every node placed' : `stuck: ${g.n - order.length} nodes never reached zero`, { title: 'ready', items: [] });
  t.free(g.n);
  return order;
}

/** Union-find with union by rank and (iterative) path compression. */
export class DSU {
  constructor(n, t) { this.p = Array.from({ length: n }, (_, i) => i); this.r = new Array(n).fill(0); this.t = t; t.alloc(2 * n); }
  find(x) {
    let r = x;
    while (this.p[r] !== r) { r = this.p[r]; this.t.op('find'); }
    while (this.p[x] !== r) { const nx = this.p[x]; this.p[x] = r; x = nx; this.t.op('find'); }
    return r;
  }
  union(a, b) {
    let x = this.find(a), y = this.find(b);
    if (x === y) return false;
    if (this.r[x] < this.r[y]) [x, y] = [y, x];
    this.p[y] = x;
    if (this.r[x] === this.r[y]) this.r[x]++;
    return true;
  }
}

/** Kruskal: sort edges by weight, add each one that joins two different components. */
export function kruskal(g, t) {
  const V = gview(t, g);
  const idx = g.edges.map((_, i) => i); t.alloc(idx.length);
  idx.sort((a, b) => { t.op('sort'); return g.edges[a][2] - g.edges[b][2]; });
  const dsu = new DSU(g.n, t);
  const tree = [];
  if (V) V.snap('sort every edge by weight, lightest first', { title: 'edges by weight', items: idx.slice(0, 7).map((i) => `${g.edges[i][2]}`) });
  for (let k = 0; k < idx.length; k++) {
    const i = idx[k];
    const [u, v, w] = g.edges[i];
    t.op('edge');
    const ok = dsu.union(u, v);
    if (ok) tree.push(i);
    if (V) {
      V.edge[i] = ok ? 2 : 3;
      if (ok) { V.node[u] = 2; V.node[v] = 2; }
      V.snap(ok ? `take ${u}–${v} (weight ${w})` : `skip ${u}–${v}: would close a cycle`, { title: 'edges by weight', items: idx.slice(k + 1, k + 8).map((j) => `${g.edges[j][2]}`) }, [u, v]);
    }
  }
  t.free(idx.length + 2 * g.n);
  return tree;
}

/** Prim (lazy): grow one tree from node 0, always taking the lightest edge leaving it. */
export function prim(g, t) {
  const V = gview(t, g);
  const inTree = new Uint8Array(g.n); t.alloc(g.n);
  const pq = new Heap(t);
  const tree = [];
  const order = [];
  const side = () => ({ title: 'priority queue', items: pq.items().slice(0, 6).map(([w, v]) => `${v}:${w}`) });
  const add = (u) => {
    inTree[u] = 1;
    t.op('visit');
    order.push(u);
    if (V) { V.node[u] = 2; V.visit(u); }
    for (const [v, w, ei] of g.adj[u]) {
      t.op('edge');
      if (!inTree[v]) { pq.push([w, v, ei]); if (V && V.node[v] === 0) V.node[v] = 1; }
    }
  };
  add(0);
  if (V) V.snap('start the tree at 0', side());
  while (pq.size) {
    const [w, v, ei] = pq.pop();
    if (inTree[v]) continue;
    tree.push(ei);
    if (V) { V.edge[ei] = 2; V.node[v] = 3; V.snap(`lightest edge out of the tree: weight ${w} to ${v}`, side(), [v]); }
    add(v);
  }
  if (V) V.snap('tree spans every reachable node', side());
  t.free(g.n);
  return { tree, order };
}

// ---- connectivity: a stream of ['u', a, b] unions and ['q', a, b] queries ----

export function unionFindConn(n, ops, t) {
  const dsu = new DSU(n, t);
  const V = t.record ? connView(t, n) : null;
  const out = [];
  for (const [k, a, b] of ops) {
    t.op('visit');
    if (k === 'u') { dsu.union(a, b); if (V) V.snap(`union ${a} and ${b}`, (x) => dsu.find(x), [a, b], ops); } else {
      const ans = dsu.find(a) === dsu.find(b);
      out.push(ans);
      if (V) V.snap(`connected(${a}, ${b})? ${ans ? 'yes' : 'no'} (same root?)`, (x) => dsu.find(x), [a, b], ops, ans);
    }
  }
  return out;
}

export function quickFind(n, ops, t) {
  const id = Array.from({ length: n }, (_, i) => i); t.alloc(n);
  const V = t.record ? connView(t, n) : null;
  const out = [];
  for (const [k, a, b] of ops) {
    t.op('visit');
    if (k === 'u') {
      const from = id[b], to = id[a];
      if (from !== to) for (let i = 0; i < n; i++) { t.op('scan'); if (id[i] === from) id[i] = to; }
      if (V) V.snap(`union ${a} and ${b}: relabel every ${from} as ${to}`, (x) => id[x], [a, b], ops);
    } else {
      const ans = id[a] === id[b];
      out.push(ans);
      if (V) V.snap(`connected(${a}, ${b})? ${ans ? 'yes' : 'no'}`, (x) => id[x], [a, b], ops, ans);
    }
  }
  return out;
}

export function bfsPerQuery(n, ops, t) {
  const adj = Array.from({ length: n }, () => []);
  const V = t.record ? connView(t, n) : null;
  const out = [];
  for (const [k, a, b] of ops) {
    t.op('visit');
    if (k === 'u') { adj[a].push(b); adj[b].push(a); t.alloc(2); if (V) V.snap(`add edge ${a}–${b}`, null, [a, b], ops); continue; }
    const seen = new Uint8Array(n); t.alloc(n);
    const q = [a]; seen[a] = 1;
    let found = a === b;
    for (let h = 0; h < q.length && !found; h++) {
      const u = q[h]; t.op('visit');
      for (const v of adj[u]) { t.op('edge'); if (!seen[v]) { seen[v] = 1; q.push(v); if (v === b) { found = true; break; } } }
    }
    t.free(n);
    out.push(found);
    if (V) V.snap(`connected(${a}, ${b})? search from ${a}… ${found ? 'yes' : 'no'}`, null, [a, b], ops, found, [...q]);
  }
  return out;
}

function connView(t, n) {
  let step = 0;
  const links = [];
  return {
    snap(msg, root, hot, ops, ans, searched) {
      const op = ops[step++];
      if (op[0] === 'u') links.push([op[1], op[2]]);
      t.snap({ conn: true, root: root ? Array.from({ length: n }, (_, i) => root(i)) : null, links: [...links], hot, ans, searched, msg, kind: op[0] });
    },
  };
}
