/**
 * Instrumented dynamic programming: knapsack variants and two-string tables.
 * Ops: 'cell' (table cell filled), 'cmp' (choice compared), 'min'/'max'
 * (which way a choice went), 'up'/'left'/'diag' (neighbour cells read),
 * 'sort' (sort comparisons), 'call' (recursive calls).
 */

function tableView(t, rows, cols) {
  if (!t.record) return null;
  const tab = Array.from({ length: rows }, () => new Array(cols).fill(null));
  return {
    tab,
    snap(cur, deps, msg, extra) { t.snap({ table: tab.map((r) => [...r]), cur, deps, msg, ...extra }); },
  };
}

/** 0/1 knapsack, bottom-up: dp[i][c] = best value using the first i items within capacity c. */
export function knapsack01(items, W, t) {
  const n = items.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0));
  t.alloc((n + 1) * (W + 1));
  const V = tableView(t, n + 1, W + 1);
  if (V) { V.tab[0].fill(0); V.snap(null, [], 'row 0: no items, value 0'); }
  for (let i = 1; i <= n; i++) {
    const { w, v } = items[i - 1];
    for (let c = 0; c <= W; c++) {
      t.op('cell');
      t.op('up');
      let best = dp[i - 1][c];
      const deps = [[i - 1, c]];
      if (w <= c) {
        t.op('up'); t.op('cmp');
        const take = dp[i - 1][c - w] + v;
        deps.push([i - 1, c - w]);
        if (take > best) { best = take; t.op('max'); }
      }
      dp[i][c] = best;
      if (V) { V.tab[i][c] = best; V.snap([i, c], deps, w <= c ? `item ${i} (w${w}, $${v}): skip = ${dp[i - 1][c]}, take = ${dp[i - 1][c - w]} + ${v}` : `item ${i} (w${w}) doesn't fit in ${c}`); }
    }
  }
  const picks = new Array(n).fill(0);
  for (let i = n, c = W; i > 0; i--) if (dp[i][c] !== dp[i - 1][c]) { picks[i - 1] = 1; c -= items[i - 1].w; }
  t.free((n + 1) * (W + 1));
  return { value: dp[n][W], picks };
}

/** Unbounded knapsack: dp[i][c] = max(dp[i-1][c], dp[i][c-w] + v) — the same row, so items repeat. */
export function knapsackUnbounded(items, W, t) {
  const n = items.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0));
  t.alloc((n + 1) * (W + 1));
  const V = tableView(t, n + 1, W + 1);
  if (V) { V.tab[0].fill(0); V.snap(null, [], 'row 0: no items, value 0'); }
  for (let i = 1; i <= n; i++) {
    const { w, v } = items[i - 1];
    for (let c = 0; c <= W; c++) {
      t.op('cell'); t.op('up');
      let best = dp[i - 1][c];
      const deps = [[i - 1, c]];
      if (w <= c) {
        t.op('left'); t.op('cmp');
        const take = dp[i][c - w] + v;
        deps.push([i, c - w]);
        if (take > best) { best = take; t.op('max'); }
      }
      dp[i][c] = best;
      if (V) { V.tab[i][c] = best; V.snap([i, c], deps, w <= c ? `item ${i} (w${w}, $${v}): skip = ${dp[i - 1][c]}, take again = ${dp[i][c - w]} + ${v}` : `item ${i} (w${w}) doesn't fit in ${c}`); }
    }
  }
  const picks = new Array(n).fill(0);
  for (let i = n, c = W; i > 0;) {
    if (dp[i][c] === dp[i - 1][c]) i--; else { picks[i - 1]++; c -= items[i - 1].w; }
  }
  t.free((n + 1) * (W + 1));
  return { value: dp[n][W], picks };
}

/** Greedy by value/weight ratio: sort, then take whatever still fits. */
export function knapsackGreedy(items, W, t) {
  const idx = items.map((_, i) => i); t.alloc(idx.length);
  idx.sort((a, b) => { t.op('sort'); return items[b].v / items[b].w - items[a].v / items[a].w; });
  const picks = new Array(items.length).fill(0);
  let cap = W, value = 0;
  const rec = t.record;
  if (rec) t.snap({ greedy: true, order: [...idx], picks: [...picks], cap, value, msg: 'rank items by value per kilo' });
  for (const i of idx) {
    t.op('cmp');
    const fits = items[i].w <= cap;
    if (fits) { cap -= items[i].w; value += items[i].v; picks[i] = 1; }
    if (rec) t.snap({ greedy: true, order: [...idx], picks: [...picks], cap, value, cur: i, msg: fits ? `take item ${i + 1} ($${items[i].v}/${items[i].w}kg)` : `item ${i + 1} no longer fits` });
  }
  t.free(idx.length);
  return { value, picks };
}

/** Brute force: try every subset by include/exclude recursion. */
export function knapsackBrute(items, W, t) {
  const n = items.length;
  let best = -1, bestPicks = null;
  const cur = new Array(n).fill(0); t.alloc(n);
  let shots = 0;
  function go(i, cap, val) {
    t.enter(); t.op('call');
    if (i === n) {
      if (val > best) { best = val; bestPicks = [...cur]; }
      if (t.record && shots++ < 40) t.snap({ brute: true, picks: [...cur], value: val, best, msg: `subset #${shots}: value ${val}${val === best ? ' (best so far)' : ''}` });
    } else {
      go(i + 1, cap, val);
      if (items[i].w <= cap) { cur[i] = 1; go(i + 1, cap - items[i].w, val + items[i].v); cur[i] = 0; }
    }
    t.exit();
  }
  go(0, W, 0);
  t.free(n);
  return { value: best, picks: bestPicks };
}

// ---- two strings ----

export function editDistance(a, b, t) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  t.alloc((n + 1) * (m + 1));
  const V = tableView(t, n + 1, m + 1);
  for (let i = 0; i <= n; i++) { dp[i][0] = i; t.op('cell'); if (V) V.tab[i][0] = i; }
  for (let j = 0; j <= m; j++) { dp[0][j] = j; t.op('cell'); if (V) V.tab[0][j] = j; }
  if (V) V.snap(null, [], 'edges: turning a prefix into "" costs its length');
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      t.op('cell'); t.op('diag'); t.op('up'); t.op('left'); t.op('cmp', 2); t.op('min');
      const same = a[i - 1] === b[j - 1];
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (same ? 0 : 1));
      if (V) { V.tab[i][j] = dp[i][j]; V.snap([i, j], [[i - 1, j - 1], [i - 1, j], [i, j - 1]], same ? `'${a[i - 1]}' = '${b[j - 1]}': min(diag, up+1, left+1) = ${dp[i][j]}` : `'${a[i - 1]}' ≠ '${b[j - 1]}': 1 + min of three neighbours = ${dp[i][j]}`); }
    }
  }
  t.free((n + 1) * (m + 1));
  return dp[n][m];
}

export function lcs(a, b, t) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  t.alloc((n + 1) * (m + 1));
  const V = tableView(t, n + 1, m + 1);
  if (V) { V.tab[0].fill(0); V.tab.forEach((r) => { r[0] = 0; }); V.snap(null, [], 'edges: nothing in common with ""'); }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      t.op('cell'); t.op('cmp');
      if (a[i - 1] === b[j - 1]) { t.op('diag'); dp[i][j] = dp[i - 1][j - 1] + 1; } else { t.op('up'); t.op('left'); t.op('max'); dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]); }
      if (V) { V.tab[i][j] = dp[i][j]; const eq = a[i - 1] === b[j - 1]; V.snap([i, j], eq ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]], eq ? `'${a[i - 1]}' matches: diagonal + 1 = ${dp[i][j]}` : `no match: max(up, left) = ${dp[i][j]}`); }
    }
  }
  t.free((n + 1) * (m + 1));
  return dp[n][m];
}

export function longestCommonSubstring(a, b, t) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  t.alloc((n + 1) * (m + 1));
  const V = tableView(t, n + 1, m + 1);
  if (V) { V.tab[0].fill(0); V.tab.forEach((r) => { r[0] = 0; }); V.snap(null, [], 'edges: empty'); }
  let best = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      t.op('cell'); t.op('cmp');
      if (a[i - 1] === b[j - 1]) { t.op('diag'); dp[i][j] = dp[i - 1][j - 1] + 1; if (dp[i][j] > best) { best = dp[i][j]; t.op('max'); } } else dp[i][j] = 0;
      if (V) { V.tab[i][j] = dp[i][j]; const eq = a[i - 1] === b[j - 1]; V.snap([i, j], eq ? [[i - 1, j - 1]] : [], eq ? `'${a[i - 1]}' matches: extend the diagonal to ${dp[i][j]}` : 'mismatch: the streak resets to 0'); }
    }
  }
  t.free((n + 1) * (m + 1));
  return best;
}

/**
 * Damerau–Levenshtein (optimal string alignment): Levenshtein's three moves
 * plus a fourth — swapping two neighbouring letters counts as one edit.
 */
export function damerau(a, b, t) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  t.alloc((n + 1) * (m + 1));
  const V = tableView(t, n + 1, m + 1);
  for (let i = 0; i <= n; i++) { dp[i][0] = i; t.op('cell'); if (V) V.tab[i][0] = i; }
  for (let j = 0; j <= m; j++) { dp[0][j] = j; t.op('cell'); if (V) V.tab[0][j] = j; }
  if (V) V.snap(null, [], 'edges: turning a prefix into "" costs its length');
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      t.op('cell'); t.op('diag'); t.op('up'); t.op('left'); t.op('cmp', 2); t.op('min');
      const same = a[i - 1] === b[j - 1];
      let best = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (same ? 0 : 1));
      const deps = [[i - 1, j - 1], [i - 1, j], [i, j - 1]];
      let swapped = false;
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        t.op('cmp'); t.op('jump');
        deps.push([i - 2, j - 2]);
        if (dp[i - 2][j - 2] + 1 < best) { best = dp[i - 2][j - 2] + 1; swapped = true; }
      }
      dp[i][j] = best;
      if (V) { V.tab[i][j] = best; V.snap([i, j], deps, swapped ? `'${a[i - 2]}${a[i - 1]}' is '${b[j - 2]}${b[j - 1]}' swapped: two cells back + 1 = ${best}` : same ? `'${a[i - 1]}' = '${b[j - 1]}': min(diag, up+1, left+1) = ${best}` : `'${a[i - 1]}' ≠ '${b[j - 1]}': 1 + min of three neighbours = ${best}`); }
    }
  }
  t.free((n + 1) * (m + 1));
  return dp[n][m];
}

/** Indel distance: insertions and deletions only (no substitution), i.e. n + m − 2·LCS. */
export function indelDistance(a, b, t) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  t.alloc((n + 1) * (m + 1));
  const V = tableView(t, n + 1, m + 1);
  for (let i = 0; i <= n; i++) { dp[i][0] = i; t.op('cell'); if (V) V.tab[i][0] = i; }
  for (let j = 0; j <= m; j++) { dp[0][j] = j; t.op('cell'); if (V) V.tab[0][j] = j; }
  if (V) V.snap(null, [], 'edges: turning a prefix into "" costs its length');
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      t.op('cell'); t.op('cmp');
      const same = a[i - 1] === b[j - 1];
      if (same) { t.op('diag'); dp[i][j] = dp[i - 1][j - 1]; } else { t.op('up'); t.op('left'); t.op('min'); dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1]); }
      if (V) { V.tab[i][j] = dp[i][j]; V.snap([i, j], same ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]], same ? `'${a[i - 1]}' matches: copy the diagonal = ${dp[i][j]}` : `no match: 1 + min(up, left) = ${dp[i][j]}`); }
    }
  }
  t.free((n + 1) * (m + 1));
  return dp[n][m];
}

/** Hamming distance: positions that differ. Only defined for equal lengths (returns null otherwise). */
export function hamming(a, b, t) {
  if (a.length !== b.length) return null;
  let d = 0;
  const rec = t.record;
  const row = rec ? new Array(a.length).fill(null) : null;
  for (let i = 0; i < a.length; i++) {
    t.op('cmp');
    if (a[i] !== b[i]) d++;
    if (rec) { row[i] = a[i] !== b[i] ? 1 : 0; t.snap({ table: [[...row]], cur: [0, i], deps: [], msg: `position ${i}: '${a[i]}' vs '${b[i]}' → ${a[i] !== b[i] ? 'differs' : 'same'} (total ${d})`, ham: true }); }
  }
  return d;
}
