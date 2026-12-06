/**
 * Instrumented cache eviction policies and container data structures.
 * Caches: run(requests, capacity, t) → { hits, misses, evictions }.
 * Ops: 'lookup', 'hit', 'miss', 'evict', 'update' (bookkeeping), 'scan'.
 * Containers: run(ops, t) → popped values. Ops: 'push', 'pop', 'cmp'.
 */

/** Shared driver: `policy` decides the victim and does its own bookkeeping. */
function cacheRun(reqs, k, t, policy) {
  const slot = new Map(); // key → frame index (for the camera)
  const frames = new Array(k).fill(null);
  t.alloc(k);
  let hits = 0, misses = 0;
  const evictions = [];
  reqs.forEach((x, time) => {
    t.op('lookup');
    let victim = null;
    const wasHit = slot.has(x);
    if (wasHit) {
      hits++; t.op('hit');
      policy.touch(x, time);
    } else {
      misses++; t.op('miss');
      let at;
      if (slot.size < k) at = frames.indexOf(null);
      else {
        victim = policy.victim(time);
        t.op('evict');
        evictions.push(victim);
        at = slot.get(victim);
        slot.delete(victim);
        policy.remove(victim);
      }
      frames[at] = x;
      slot.set(x, at);
      policy.add(x, time);
    }
    if (t.record) {
      t.snap({ cache: true, frames: [...frames], meta: frames.map((f) => (f == null ? '' : policy.meta(f, time))), req: x, time, hit: wasHit, victim, reqs, hits, misses });
    }
  });
  t.free(k);
  return { hits, misses, evictions };
}

export function lruCache(reqs, k, t) {
  const order = new Map(); // insertion order = recency (oldest first)
  return cacheRun(reqs, k, t, {
    touch(x) { order.delete(x); order.set(x, 1); t.op('update'); },
    add(x) { order.set(x, 1); t.op('update'); },
    remove(x) { order.delete(x); },
    victim() { return order.keys().next().value; },
    meta(x) { let i = 0; for (const key of order.keys()) { if (key === x) break; i++; } return i === order.size - 1 ? 'newest' : i === 0 ? 'oldest' : ''; },
  });
}

export function fifoCache(reqs, k, t) {
  const q = [];
  return cacheRun(reqs, k, t, {
    touch() {},
    add(x) { q.push(x); t.op('update'); },
    remove(x) { q.splice(q.indexOf(x), 1); },
    victim() { return q[0]; },
    meta(x) { return q[0] === x ? 'first in' : ''; },
  });
}

/** LFU: evict the least frequently used; ties go to the least recently used. */
export function lfuCache(reqs, k, t) {
  const info = new Map();
  return cacheRun(reqs, k, t, {
    touch(x, time) { const e = info.get(x); e.count++; e.last = time; t.op('update'); },
    add(x, time) { info.set(x, { count: 1, last: time }); t.op('update'); },
    remove(x) { info.delete(x); },
    victim() {
      let best = null, bc = Infinity, bl = Infinity;
      for (const [x, e] of info) { t.op('scan'); if (e.count < bc || (e.count === bc && e.last < bl)) { best = x; bc = e.count; bl = e.last; } }
      return best;
    },
    meta(x) { return `×${info.get(x).count}`; },
  });
}

/** MRU: evict the most recently used item. */
export function mruCache(reqs, k, t) {
  const order = new Map();
  return cacheRun(reqs, k, t, {
    touch(x) { order.delete(x); order.set(x, 1); t.op('update'); },
    add(x) { order.set(x, 1); t.op('update'); },
    remove(x) { order.delete(x); },
    victim() { let last; for (const key of order.keys()) last = key; return last; },
    meta(x) { let last; for (const key of order.keys()) last = key; return last === x ? 'newest' : ''; },
  });
}

// ---- containers ----

function containerRun(ops, t, impl) {
  const out = [];
  for (const [op, x] of ops) {
    if (op === 'push') { impl.push(x); t.op('push'); t.alloc(1); } else if (impl.size()) { out.push(impl.pop()); t.op('pop'); t.free(1); }
    if (t.record) t.snap({ ds: true, items: impl.view(), out: [...out], op, x: op === 'push' ? x : out[out.length - 1], msg: op === 'push' ? `push ${x}` : `pop → ${out[out.length - 1]}` });
  }
  return out;
}

export function stackDS(ops, t) {
  const s = [];
  return containerRun(ops, t, { push: (x) => s.push(x), pop: () => s.pop(), size: () => s.length, view: () => [...s] });
}

export function queueDS(ops, t) {
  const q = []; let head = 0;
  return containerRun(ops, t, {
    push: (x) => q.push(x),
    pop: () => { const x = q[head++]; if (head > 64 && head * 2 > q.length) { q.splice(0, head); head = 0; } return x; },
    size: () => q.length - head,
    view: () => q.slice(head),
  });
}

/** Min-priority queue on a binary heap. */
export function priorityQueueDS(ops, t) {
  const h = [];
  const less = (i, j) => { t.op('cmp'); return h[i] < h[j]; };
  return containerRun(ops, t, {
    push(x) {
      h.push(x);
      for (let i = h.length - 1; i > 0;) { const p = (i - 1) >> 1; if (!less(i, p)) break; [h[i], h[p]] = [h[p], h[i]]; i = p; }
    },
    pop() {
      const top = h[0], last = h.pop();
      if (h.length) {
        h[0] = last;
        for (let i = 0; ;) {
          const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < h.length && less(l, m)) m = l;
          if (r < h.length && less(r, m)) m = r;
          if (m === i) break;
          [h[i], h[m]] = [h[m], h[i]]; i = m;
        }
      }
      return top;
    },
    size: () => h.length,
    view: () => [...h].sort((a, b) => a - b),
  });
}

// ---------------------------------------------------------------- look-alikes

/**
 * CLOCK (second chance): slots sit in a ring with a "used" bit each. A hit
 * sets the bit. To evict, the hand sweeps: a set bit is cleared and spared,
 * the first clear bit is the victim. Newcomers start with the bit clear.
 */
export function clockCache(reqs, k, t) {
  const ring = []; // keys in ring order
  const used = new Map();
  let hand = 0, freed = -1;
  return cacheRun(reqs, k, t, {
    touch(x) { used.set(x, 1); t.op('update'); },
    add(x) {
      if (freed >= 0) { ring[freed] = x; hand = (freed + 1) % k; freed = -1; } else ring.push(x);
      used.set(x, 0); t.op('update');
    },
    remove(x) { used.delete(x); },
    victim() {
      for (;;) {
        const x = ring[hand];
        t.op('scan');
        if (used.get(x)) { used.set(x, 0); hand = (hand + 1) % k; } else { freed = hand; return x; }
      }
    },
    meta(x) { return `${used.get(x) ? 'used' : ''}${ring[hand % Math.max(1, ring.length)] === x ? ' ◄' : ''}`.trim(); },
  });
}

/** LIFO: evict the most recently *loaded* item, however often anything is used. */
export function lifoCache(reqs, k, t) {
  const st = [];
  return cacheRun(reqs, k, t, {
    touch() {},
    add(x) { st.push(x); t.op('update'); },
    remove(x) { st.splice(st.indexOf(x), 1); },
    victim() { return st[st.length - 1]; },
    meta(x) { return st[st.length - 1] === x ? 'last in' : ''; },
  });
}
