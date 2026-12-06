/**
 * Instrumented searches over an array (sorted unless an experiment says not)
 * and pair-sum finders. Every array read is a 'probe'; probed indices go to
 * t.log when t.keep is on, and footage frames show the probes.
 */

function prober(t, a, extra) {
  return (i, msg, more) => {
    t.op('probe');
    t.note(i);
    if (t.record) t.snap({ a: [...a], hl: [[i, 'cmp']], msg: msg ?? `look at slot ${i}: ${a[i]}`, ...extra(), ...more });
    return a[i];
  };
}

export function linearSearch(a, x, t) {
  const probe = prober(t, a, () => ({}));
  for (let i = 0; i < a.length; i++) if (probe(i, `slot ${i}: ${a[i]} = ${x}?`, { range: [i, a.length - 1] }) === x) return i;
  return -1;
}

export function binarySearch(a, x, t) {
  let lo = 0, hi = a.length - 1;
  const probe = prober(t, a, () => ({ range: [lo, hi] }));
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const v = probe(mid, `middle of [${lo}..${hi}] is ${a[mid]}`);
    if (v === x) return mid;
    if (v < x) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}

export function jumpSearch(a, x, t) {
  const n = a.length;
  const step = Math.max(1, Math.floor(Math.sqrt(n)));
  let lo = 0, hi = Math.min(step, n) - 1;
  const probe = prober(t, a, () => ({ range: [lo, hi] }));
  while (probe(hi, `jump: end of block [${lo}..${hi}] is ${a[hi]}`) < x) {
    lo = hi + 1;
    if (lo >= n) return -1;
    hi = Math.min(hi + step, n - 1);
  }
  for (let i = lo; i <= hi; i++) {
    const v = probe(i, `walk the block: slot ${i} is ${a[i]}`);
    if (v === x) return i;
    if (v > x) return -1;
  }
  return -1;
}

export function interpolationSearch(a, x, t) {
  let lo = 0, hi = a.length - 1;
  const probe = prober(t, a, () => ({ range: [lo, hi] }));
  while (lo <= hi) {
    const vl = probe(lo, `low end ${a[lo]}`), vh = probe(hi, `high end ${a[hi]}`);
    if (x < vl || x > vh) return -1;
    const pos = vh === vl ? lo : lo + Math.floor(((x - vl) * (hi - lo)) / (vh - vl));
    const v = probe(pos, `estimate by value: slot ${pos} is ${a[pos]}`);
    if (v === x) return pos;
    if (v < x) lo = pos + 1; else hi = pos - 1;
  }
  return -1;
}

export function exponentialSearch(a, x, t) {
  const n = a.length;
  if (!n) return -1;
  let lo = 0, hi = 0;
  const probe = prober(t, a, () => ({ range: [lo, hi] }));
  if (probe(0, `first slot is ${a[0]}`) === x) return 0;
  let i = 1;
  while (i < n) {
    hi = i;
    if (probe(i, `gallop: slot ${i} is ${a[i]}`) > x) break;
    i *= 2;
  }
  lo = Math.floor(i / 2);
  hi = Math.min(i, n - 1);
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const v = probe(mid, `binary search in [${lo}..${hi}]: ${a[mid]}`);
    if (v === x) return mid;
    if (v < x) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}

// ---- pair sum: find i < j with a[i] + a[j] === target, or null ----

function pairProber(t, a, target, state) {
  return (i, msg) => {
    t.op('probe');
    t.note(i);
    if (t.record) t.snap({ a: [...a], hl: [...state.marks(), [i, 'cmp']], msg: msg ?? `read slot ${i}: ${a[i]}`, target, ptr: state.ptr?.(), set: state.set?.() });
    return a[i];
  };
}

export function twoPointer(a, target, t) {
  let i = 0, j = a.length - 1;
  const st = { marks: () => [[i, 'pivot'], [j, 'pivot']], ptr: () => [i, j] };
  const probe = pairProber(t, a, target, st);
  if (a.length < 2) return null;
  let x = probe(i, `left pointer at ${a[i]}`), y = probe(j, `right pointer at ${a[j]}`);
  while (i < j) {
    t.op('cmp');
    const s = x + y;
    if (t.record) t.snap({ a: [...a], hl: [[i, 'pivot'], [j, 'pivot']], msg: `${x} + ${y} = ${s} ${s === target ? '=' : s < target ? '<' : '>'} ${target}`, target, ptr: [i, j] });
    if (s === target) return [i, j];
    if (s < target) { i++; if (i < j) x = probe(i, 'too small: move left pointer right'); } else { j--; if (i < j) y = probe(j, 'too big: move right pointer left'); }
  }
  return null;
}

export function bruteForcePairs(a, target, t) {
  const st = { marks: () => [] };
  const probe = pairProber(t, a, target, st);
  for (let i = 0; i < a.length; i++) {
    const x = probe(i, `fix slot ${i}: ${a[i]}`);
    for (let j = i + 1; j < a.length; j++) {
      const y = probe(j, `try ${x} + ${a[j]}`);
      t.op('cmp');
      if (x + y === target) return [i, j];
    }
  }
  return null;
}

export function binarySearchPairs(a, target, t) {
  const st = { marks: () => [] };
  const probe = pairProber(t, a, target, st);
  for (let i = 0; i < a.length - 1; i++) {
    const want = target - probe(i, `fix ${a[i]}: binary search for ${target - a[i]}`);
    let lo = i + 1, hi = a.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const v = probe(mid, `looking for ${want}: slot ${mid} is ${a[mid]}`);
      t.op('cmp');
      if (v === want) return [i, mid];
      if (v < want) lo = mid + 1; else hi = mid - 1;
    }
  }
  return null;
}

export function hashSetPairs(a, target, t) {
  const seen = new Map();
  const st = { marks: () => [], set: () => [...seen.keys()] };
  const probe = pairProber(t, a, target, st);
  for (let j = 0; j < a.length; j++) {
    const y = probe(j, `read ${a[j]}: is ${target - a[j]} in the set?`);
    t.op('hash');
    if (seen.has(target - y)) return [seen.get(target - y), j];
    t.op('hash');
    if (!seen.has(y)) { seen.set(y, j); t.alloc(1); }
  }
  return null;
}

// ---------------------------------------------------------------- look-alikes (appended below the pair finders)

/** Ternary search: two probes cut the range into thirds; keep the third that can still hold x. */
export function ternarySearch(a, x, t) {
  let lo = 0, hi = a.length - 1;
  const probe = prober(t, a, () => ({ range: [lo, hi] }));
  while (lo <= hi) {
    const third = Math.floor((hi - lo) / 3);
    const m1 = lo + third, m2 = hi - third;
    const v1 = probe(m1, `one third into [${lo}..${hi}]: ${a[m1]}`);
    if (v1 === x) return m1;
    if (x < v1) { hi = m1 - 1; continue; }
    const v2 = probe(m2, `two thirds into [${lo}..${hi}]: ${a[m2]}`);
    if (v2 === x) return m2;
    if (x > v2) lo = m2 + 1; else { lo = m1 + 1; hi = m2 - 1; }
  }
  return -1;
}

/** Fibonacci search: probe offsets are Fibonacci numbers, so the range shrinks by the golden ratio using only + and −. */
export function fibonacciSearch(a, x, t) {
  const n = a.length;
  let f2 = 0, f1 = 1, f = 1; // F(k−2), F(k−1), F(k)
  while (f < n) { f2 = f1; f1 = f; f = f1 + f2; }
  let offset = -1;
  const probe = prober(t, a, () => ({ range: [offset + 1, Math.min(offset + f, n - 1)] }));
  while (f > 1) {
    const i = Math.min(offset + f2, n - 1);
    const v = probe(i, `step ${f2} past slot ${offset}: ${a[i]}`);
    if (v === x) return i;
    if (v < x) { f = f1; f1 = f2; f2 = f - f1; offset = i; } else { f = f2; f1 -= f2; f2 = f - f1; }
  }
  if (f1 && offset + 1 < n && probe(offset + 1, `last candidate: ${a[offset + 1]}`) === x) return offset + 1;
  return -1;
}
