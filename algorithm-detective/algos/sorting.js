/**
 * Instrumented sorting algorithms. Each sorts `a` in place (by key(item)),
 * reporting comparisons, swaps, writes, reads, memory and recursion to the
 * tracer `t`. When t.record is on, every step also becomes a footage frame.
 */
const ID = (x) => x;

/** Instrumented view over the array being sorted (and an optional aux buffer for the camera). */
function view(t, a, key) {
  const done = new Set();
  let disp = null; // what the camera shows as the aux row
  const frame = (hl, msg, auxHl = []) => t.snap({
    a: a.map(key),
    aux: disp ? disp.map((x) => (x == null ? null : key(x))) : null,
    hl, auxHl, done: [...done], msg,
  });
  return {
    a, key,
    k: (i) => key(a[i]),
    /** compare a[i] with a[j]: negative, zero or positive */
    cmp(i, j) {
      t.op('cmp');
      if (t.record) frame([[i, 'cmp'], [j, 'cmp']], `compare ${key(a[i])} and ${key(a[j])}`);
      return key(a[i]) - key(a[j]);
    },
    /** compare two held values (not in the array); i/j are camera hints */
    cmpVals(x, y, hl = [], msg, auxHl) {
      t.op('cmp');
      if (t.record) frame(hl, msg ?? `compare ${key(x)} and ${key(y)}`, auxHl);
      return key(x) - key(y);
    },
    swap(i, j) {
      t.op('swap');
      const x = a[i]; a[i] = a[j]; a[j] = x;
      if (t.record) frame([[i, 'swap'], [j, 'swap']], `swap ${key(a[j])} and ${key(a[i])}`);
    },
    write(i, v, msg, auxHl) {
      t.op('write');
      a[i] = v;
      if (t.record) frame([[i, 'write']], msg ?? `write ${key(v)} into slot ${i}`, auxHl);
    },
    read(i, msg) {
      t.op('read');
      if (t.record) frame([[i, 'read']], msg ?? `read ${key(a[i])}`);
      return a[i];
    },
    show(hl, msg, auxHl) { if (t.record) frame(hl, msg, auxHl); },
    done(i) { if (t.record) done.add(i); },
    doneRange(lo, hi) { if (t.record) for (let i = lo; i < hi; i++) done.add(i); },
    finish() { if (t.record) { for (let i = 0; i < a.length; i++) done.add(i); disp = null; frame([], 'sorted'); } },
    setDisp(d) { disp = d; },
  };
}

export function bubbleSort(a, t, key = ID) {
  const v = view(t, a, key);
  const n = a.length;
  for (let end = n - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (v.cmp(i, i + 1) > 0) { v.swap(i, i + 1); swapped = true; }
    }
    v.done(end);
    if (!swapped) { v.show([], 'a full pass with no swaps: stop early'); break; }
  }
  v.finish();
  return a;
}

/** Insertion sort, swapping the new item left until it fits. */
export function insertionSort(a, t, key = ID) {
  const v = view(t, a, key);
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0 && v.cmp(j - 1, j) > 0; j--) v.swap(j - 1, j);
  }
  v.finish();
  return a;
}

export function selectionSort(a, t, key = ID) {
  const v = view(t, a, key);
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let m = i;
    for (let j = i + 1; j < n; j++) if (v.cmp(j, m) < 0) m = j;
    if (m !== i) v.swap(i, m);
    v.done(i);
  }
  v.finish();
  return a;
}

/** Top-down merge sort; each merge copies its range into a temporary buffer. */
export function mergeSort(a, t, key = ID) {
  const v = view(t, a, key);
  const n = a.length;
  const disp = t.record ? new Array(n).fill(null) : null;
  function merge(lo, mid, hi) {
    const tmp = a.slice(lo, hi);
    t.alloc(tmp.length);
    t.op('write', tmp.length);
    if (disp) { for (let i = lo; i < hi; i++) disp[i] = a[i]; v.setDisp(disp); v.show([], `copy ${hi - lo} items into the buffer`, tmp.map((_, i) => [lo + i, 'read'])); }
    let i = 0, j = mid - lo, k = lo;
    const L = mid - lo, R = hi - lo;
    while (i < L && j < R) {
      const c = v.cmpVals(tmp[i], tmp[j], [], undefined, [[lo + i, 'cmp'], [lo + j, 'cmp']]);
      if (c <= 0) v.write(k++, tmp[i++]); else v.write(k++, tmp[j++]);
    }
    while (i < L) v.write(k++, tmp[i++]);
    while (j < R) v.write(k++, tmp[j++]);
    t.free(tmp.length);
    if (disp) { for (let x = lo; x < hi; x++) disp[x] = null; }
  }
  function rec(lo, hi) {
    t.enter();
    if (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      rec(lo, mid);
      rec(mid, hi);
      merge(lo, mid, hi);
    }
    t.exit();
  }
  rec(0, n);
  v.finish();
  return a;
}

/** Quicksort: Lomuto partition around a random pivot (moved to the end of the range). */
export function quickSort(a, t, key = ID) {
  const v = view(t, a, key);
  function rec(lo, hi) {
    t.enter();
    if (lo < hi) {
      const p = lo + Math.floor(t.rng() * (hi - lo + 1));
      if (p !== hi) v.swap(p, hi);
      v.show([[hi, 'pivot']], `pivot ${v.k(hi)} (picked at random)`);
      let i = lo;
      for (let j = lo; j < hi; j++) {
        if (v.cmp(j, hi) <= 0) { if (i !== j) v.swap(i, j); i++; }
      }
      if (i !== hi) v.swap(i, hi);
      v.done(i);
      rec(lo, i - 1);
      rec(i + 1, hi);
    } else if (lo === hi) v.done(lo);
    t.exit();
  }
  rec(0, a.length - 1);
  v.finish();
  return a;
}

export function heapSort(a, t, key = ID) {
  const v = view(t, a, key);
  const n = a.length;
  function sift(i, size) {
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < size && v.cmp(l, m) > 0) m = l;
      if (r < size && v.cmp(r, m) > 0) m = r;
      if (m === i) return;
      v.swap(i, m);
      i = m;
    }
  }
  for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
  v.show([], 'heap built: the largest is on top');
  for (let end = n - 1; end > 0; end--) {
    v.swap(0, end);
    v.done(end);
    sift(0, end);
  }
  v.finish();
  return a;
}

// Ciura's gap sequence, extended by ×2.25
const GAPS = [1, 4, 10, 23, 57, 132, 301, 701, 1577, 3548, 7983, 17961];

/** Shell sort: gapped insertion sort (by swaps) with shrinking gaps. */
export function shellSort(a, t, key = ID) {
  const v = view(t, a, key);
  const n = a.length;
  for (let g = GAPS.length - 1; g >= 0; g--) {
    const gap = GAPS[g];
    if (gap >= n) continue;
    v.show([], `gap ${gap}`);
    for (let i = gap; i < n; i++) {
      for (let j = i; j >= gap && v.cmp(j - gap, j) > 0; j -= gap) v.swap(j - gap, j);
    }
  }
  v.finish();
  return a;
}

/** Counting sort (stable): tally keys, prefix-sum, place from the right into an output array. */
export function countingSort(a, t, key = ID) {
  const v = view(t, a, key);
  const n = a.length;
  let max = 0;
  for (let i = 0; i < n; i++) { const x = key(v.read(i, `scan ${v.k(i)} for the largest key`)); if (x > max) max = x; }
  const K = max + 1;
  const count = new Array(K).fill(0);
  t.alloc(K);
  for (let i = 0; i < n; i++) { const x = key(v.read(i, `tally a ${v.k(i)}`)); count[x]++; t.op('write'); }
  for (let k = 1; k < K; k++) { count[k] += count[k - 1]; t.op('write'); }
  const out = new Array(n).fill(null);
  t.alloc(n);
  if (t.record) v.setDisp(out);
  for (let i = n - 1; i >= 0; i--) {
    const item = v.read(i, `place ${v.k(i)}`);
    const pos = --count[key(item)];
    out[pos] = item;
    t.op('write');
    v.show([[i, 'read']], `${key(item)} goes to output slot ${pos}`, [[pos, 'write']]);
  }
  for (let i = 0; i < n; i++) v.write(i, out[i], `copy back ${key(out[i])}`, [[i, 'read']]);
  t.free(n + K);
  v.finish();
  return a;
}

/** LSD radix sort, base 10: one stable counting pass per digit, least significant first. */
export function radixSort(a, t, key = ID) {
  const v = view(t, a, key);
  const n = a.length;
  let max = 0;
  for (let i = 0; i < n; i++) { const x = key(v.read(i, 'scan for the longest key')); if (x > max) max = x; }
  for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
    const count = new Array(10).fill(0);
    const out = new Array(n).fill(null);
    t.alloc(n + 10);
    const d = (x) => Math.floor(key(x) / exp) % 10;
    const place = exp === 1 ? 'ones' : exp === 10 ? 'tens' : exp === 100 ? 'hundreds' : `${exp}s`;
    for (let i = 0; i < n; i++) { count[d(v.read(i, `${place} digit of ${v.k(i)}`))]++; t.op('write'); }
    for (let k = 1; k < 10; k++) { count[k] += count[k - 1]; t.op('write'); }
    if (t.record) v.setDisp(out);
    for (let i = n - 1; i >= 0; i--) {
      const item = v.read(i, `bucket ${v.k(i)} by its ${place} digit`);
      const pos = --count[d(item)];
      out[pos] = item;
      t.op('write');
      v.show([[i, 'read']], `${key(item)} → slot ${pos} (${place} digit ${d(item)})`, [[pos, 'write']]);
    }
    for (let i = 0; i < n; i++) v.write(i, out[i], `copy back after the ${place} pass`, [[i, 'read']]);
    t.free(n + 10);
    if (t.record) v.setDisp(null);
  }
  v.finish();
  return a;
}

/**
 * Timsort-like hybrid: find natural runs (reversing strictly descending ones),
 * extend short runs to `minrun` with binary insertion sort, keep a run stack
 * with Timsort's merge invariants and merge neighbours via a temp copy of the
 * smaller run. (No galloping mode.) opts.minMerge shrinks runs for the camera.
 */
export function timSort(a, t, key = ID, opts = {}) {
  const v = view(t, a, key);
  const n = a.length;
  const MIN_MERGE = opts.minMerge ?? 32;
  const disp = t.record ? new Array(n).fill(null) : null;

  function minRun(len) {
    let r = 0;
    while (len >= MIN_MERGE) { r |= len & 1; len >>= 1; }
    return len + r;
  }
  function reverse(lo, hi) { // inclusive range
    while (lo < hi) v.swap(lo++, hi--);
  }
  function countRun(lo) {
    let hi = lo + 1;
    if (hi === n) return 1;
    if (v.cmp(hi, lo) < 0) { // strictly descending
      hi++;
      while (hi < n && v.cmp(hi, hi - 1) < 0) hi++;
      v.show([[lo, 'pivot'], [hi - 1, 'pivot']], `descending run of ${hi - lo}: reverse it`);
      reverse(lo, hi - 1);
    } else {
      hi++;
      while (hi < n && v.cmp(hi, hi - 1) >= 0) hi++;
    }
    return hi - lo;
  }
  function binaryInsertion(lo, hi, start) { // [lo, start) is sorted; insert [start, hi)
    for (let i = start; i < hi; i++) {
      const item = a[i];
      let l = lo, r = i;
      while (l < r) {
        const m = (l + r) >> 1;
        if (v.cmpVals(item, a[m], [[i, 'pivot'], [m, 'cmp']], `binary search: where does ${key(item)} go?`) < 0) r = m; else l = m + 1;
      }
      for (let j = i; j > l; j--) v.write(j, a[j - 1], `shift ${key(a[j - 1])} right`);
      if (l !== i) v.write(l, item, `insert ${key(item)}`);
    }
  }
  function mergeLo(base1, len1, len2) {
    const tmp = a.slice(base1, base1 + len1);
    t.alloc(len1); t.op('write', len1);
    if (disp) { for (let i = 0; i < len1; i++) disp[base1 + i] = tmp[i]; v.setDisp(disp); v.show([], `copy the smaller (left) run of ${len1} to the buffer`); }
    let i = 0, j = base1 + len1, k = base1;
    const end2 = base1 + len1 + len2;
    while (i < len1 && j < end2) {
      if (v.cmpVals(a[j], tmp[i], [[j, 'cmp']], undefined, [[base1 + i, 'cmp']]) < 0) v.write(k++, a[j++]);
      else { if (disp) disp[base1 + i] = null; v.write(k++, tmp[i++]); }
    }
    while (i < len1) { if (disp) disp[base1 + i] = null; v.write(k++, tmp[i++]); }
    t.free(len1);
    if (disp) { disp.fill(null); v.setDisp(null); }
  }
  function mergeHi(base1, len1, len2) {
    const base2 = base1 + len1;
    const tmp = a.slice(base2, base2 + len2);
    t.alloc(len2); t.op('write', len2);
    if (disp) { for (let i = 0; i < len2; i++) disp[base2 + i] = tmp[i]; v.setDisp(disp); v.show([], `copy the smaller (right) run of ${len2} to the buffer`); }
    let i = base1 + len1 - 1, j = len2 - 1, k = base2 + len2 - 1;
    while (i >= base1 && j >= 0) {
      if (v.cmpVals(tmp[j], a[i], [[i, 'cmp']], undefined, [[base2 + j, 'cmp']]) < 0) v.write(k--, a[i--]);
      else { if (disp) disp[base2 + j] = null; v.write(k--, tmp[j--]); }
    }
    while (j >= 0) { if (disp) disp[base2 + j] = null; v.write(k--, tmp[j--]); }
    t.free(len2);
    if (disp) { disp.fill(null); v.setDisp(null); }
  }
  const runs = [];
  function mergeAt(i) {
    const r1 = runs[i], r2 = runs[i + 1];
    runs[i] = { base: r1.base, len: r1.len + r2.len };
    runs.splice(i + 1, 1);
    // skip the merge entirely when the two runs are already in order
    if (v.cmp(r2.base, r2.base - 1) >= 0) return;
    if (r1.len <= r2.len) mergeLo(r1.base, r1.len, r2.len); else mergeHi(r1.base, r1.len, r2.len);
  }
  function collapse() {
    while (runs.length > 1) {
      let k = runs.length - 2;
      if ((k > 0 && runs[k - 1].len <= runs[k].len + runs[k + 1].len) || (k > 1 && runs[k - 2].len <= runs[k - 1].len + runs[k].len)) {
        if (runs[k - 1].len < runs[k + 1].len) k--;
        mergeAt(k);
      } else if (runs[k].len <= runs[k + 1].len) mergeAt(k);
      else break;
    }
  }

  if (n < 2) { v.finish(); return a; }
  const mr = minRun(n);
  let lo = 0;
  while (lo < n) {
    let len = countRun(lo);
    if (len < mr) {
      const force = Math.min(mr, n - lo);
      binaryInsertion(lo, lo + force, lo + len);
      len = force;
    }
    v.show(Array.from({ length: len }, (_, x) => [lo + x, 'run']), `run of ${len} ready`);
    runs.push({ base: lo, len });
    collapse();
    lo += len;
  }
  while (runs.length > 1) {
    let k = runs.length - 2;
    if (k > 0 && runs[k - 1].len < runs[k + 1].len) k--;
    mergeAt(k);
  }
  v.finish();
  return a;
}

// ---------------------------------------------------------------- look-alikes

/** Binary insertion sort: binary-search the sorted prefix for the slot, then shift everything right by one. */
export function binaryInsertionSort(a, t, key = ID) {
  const v = view(t, a, key);
  for (let i = 1; i < a.length; i++) {
    const item = a[i];
    let l = 0, r = i;
    while (l < r) {
      const m = (l + r) >> 1;
      if (v.cmpVals(item, a[m], [[i, 'pivot'], [m, 'cmp']], `where does ${key(item)} go? compare with ${key(a[m])}`) < 0) r = m; else l = m + 1;
    }
    for (let j = i; j > l; j--) v.write(j, a[j - 1], `shift ${key(a[j - 1])} right`);
    if (l !== i) v.write(l, item, `insert ${key(item)}`);
  }
  v.finish();
  return a;
}

/** Cocktail shaker sort: a neighbour-swapping pass to the right, then one back to the left; stops after a clean pass. */
export function cocktailSort(a, t, key = ID) {
  const v = view(t, a, key);
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    let swapped = false;
    for (let i = lo; i < hi; i++) if (v.cmp(i, i + 1) > 0) { v.swap(i, i + 1); swapped = true; }
    v.done(hi);
    hi--;
    if (!swapped) { v.show([], 'a full pass with no swaps: stop early'); break; }
    swapped = false;
    for (let i = hi; i > lo; i--) if (v.cmp(i - 1, i) > 0) { v.swap(i - 1, i); swapped = true; }
    v.done(lo);
    lo++;
    if (!swapped) { v.show([], 'a full pass with no swaps: stop early'); break; }
  }
  v.finish();
  return a;
}

/** Gnome sort: one position, no inner loop. In order? step right. Out of order? swap and step left. */
export function gnomeSort(a, t, key = ID) {
  const v = view(t, a, key);
  let pos = 1;
  while (pos < a.length) {
    if (pos === 0 || v.cmp(pos - 1, pos) <= 0) pos++;
    else { v.swap(pos - 1, pos); pos--; }
  }
  v.finish();
  return a;
}

/** Double selection sort: each round scans what is left for both the smallest and the largest and swaps them to the two ends. */
export function doubleSelectionSort(a, t, key = ID) {
  const v = view(t, a, key);
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    let mn = lo, mx = lo;
    for (let j = lo + 1; j <= hi; j++) {
      if (v.cmp(j, mn) < 0) mn = j;
      else if (v.cmp(j, mx) > 0) mx = j;
    }
    if (mn !== lo) v.swap(lo, mn);
    if (mx === lo) mx = mn; // the largest was just swapped away from the front
    if (mx !== hi) v.swap(mx, hi);
    v.done(lo); v.done(hi);
    lo++; hi--;
  }
  v.finish();
  return a;
}

/** Quicksort with Hoare's partition: a random pivot value, two pointers closing in from both ends. */
export function quickSortHoare(a, t, key = ID) {
  const v = view(t, a, key);
  function rec(lo, hi) {
    t.enter();
    if (lo < hi) {
      const p = lo + Math.floor(t.rng() * (hi - lo + 1));
      if (p !== lo) v.swap(p, lo);
      const pivot = a[lo];
      v.show([[lo, 'pivot']], `pivot ${key(pivot)} (picked at random)`);
      let i = lo - 1, j = hi + 1;
      for (;;) {
        do { i++; } while (v.cmpVals(a[i], pivot, [[i, 'cmp'], [lo, 'pivot']], `from the left: ${key(a[i])} vs pivot ${key(pivot)}`) < 0);
        do { j--; } while (v.cmpVals(a[j], pivot, [[j, 'cmp'], [lo, 'pivot']], `from the right: ${key(a[j])} vs pivot ${key(pivot)}`) > 0);
        if (i >= j) break;
        v.swap(i, j);
      }
      rec(lo, j);
      rec(j + 1, hi);
    } else if (lo === hi) v.done(lo);
    t.exit();
  }
  rec(0, a.length - 1);
  v.finish();
  return a;
}
