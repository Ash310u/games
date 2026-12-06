/**
 * Instrumented pattern search. Each returns every (possibly overlapping)
 * match start. Ops: 'cmp' (character comparison), 'hash' (hash update or
 * hash comparison), 'pre' (preprocessing step). With t.keep, each character
 * comparison logs [textIndex, patternIndex].
 */

function charCmp(t, text, pat) {
  return (ti, pj) => {
    t.op('cmp');
    t.note([ti, pj]);
    return text[ti] === pat[pj];
  };
}
const shot = (t, text, pat, shift, j, ok, found, msg, extra) => {
  if (t.record) t.snap({ text, pat, shift, j, ok, found: [...found], msg, ...extra });
};

export function naiveSearch(text, pat, t) {
  const n = text.length, m = pat.length, eq = charCmp(t, text, pat), found = [];
  for (let s = 0; s + m <= n; s++) {
    let j = 0;
    while (j < m) {
      const ok = eq(s + j, j);
      shot(t, text, pat, s, j, ok, found, ok ? `'${pat[j]}' matches` : `'${text[s + j]}' ≠ '${pat[j]}': slide by one, start over`);
      if (!ok) break;
      j++;
    }
    if (j === m) { found.push(s); shot(t, text, pat, s, -1, true, found, `match at ${s}`); }
  }
  return found;
}

export function kmpTable(pat, t) {
  const m = pat.length, fail = new Array(m).fill(0);
  t.alloc(m);
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && pat[i] !== pat[k]) { k = fail[k - 1]; t.op('pre'); }
    t.op('pre');
    if (pat[i] === pat[k]) k++;
    fail[i] = k;
  }
  return fail;
}

export function kmpSearch(text, pat, t) {
  const n = text.length, m = pat.length, eq = charCmp(t, text, pat), found = [];
  const fail = kmpTable(pat, t);
  const ex = { fail };
  for (let i = 0, k = 0; i < n; i++) {
    for (;;) {
      const ok = eq(i, k);
      shot(t, text, pat, i - k, k, ok, found, ok ? `'${pat[k]}' matches` : k > 0 ? `mismatch: reuse ${fail[k - 1]} matched chars (table), keep the text pointer` : 'mismatch at the start: move on', ex);
      if (ok) { k++; break; }
      if (k === 0) break;
      k = fail[k - 1];
    }
    if (k === m) { found.push(i - m + 1); shot(t, text, pat, i - m + 1, -1, true, found, `match at ${i - m + 1}`, ex); k = fail[k - 1]; }
  }
  t.free(m);
  return found;
}

/** Rabin–Karp with a polynomial rolling hash; on equal hashes, characters are checked. */
export function rabinKarp(text, pat, t, { mod = 1000000007, base = 31 } = {}) {
  const n = text.length, m = pat.length, eq = charCmp(t, text, pat), found = [];
  if (m > n) return found;
  const code = (c) => c.charCodeAt(0) - 96;
  let hp = 0, ht = 0, pow = 1;
  for (let j = 0; j < m; j++) {
    hp = (hp * base + code(pat[j])) % mod;
    ht = (ht * base + code(text[j])) % mod;
    t.op('hash', 2);
    if (j < m - 1) pow = (pow * base) % mod;
  }
  for (let s = 0; ; s++) {
    t.op('hash');
    const ex = { hashT: ht, hashP: hp };
    if (ht === hp) {
      shot(t, text, pat, s, -1, null, found, `window hash ${ht} = pattern hash ${hp}: check the letters`, ex);
      let j = 0;
      while (j < m && eq(s + j, j)) { shot(t, text, pat, s, j, true, found, `'${pat[j]}' matches`, ex); j++; }
      if (j === m) { found.push(s); shot(t, text, pat, s, -1, true, found, `match at ${s}`, ex); } else shot(t, text, pat, s, j, false, found, 'hash collision: a false alarm', ex);
    } else shot(t, text, pat, s, -1, null, found, `window hash ${ht} ≠ ${hp}: roll on`, ex);
    if (s + m >= n) break;
    ht = ((ht - code(text[s]) * pow % mod + mod) * base + code(text[s + m])) % mod;
    t.op('hash');
  }
  return found;
}

/** Boyer–Moore–Horspool: compare right to left; on mismatch shift by the table entry for the window's last char. */
export function horspool(text, pat, t) {
  const n = text.length, m = pat.length, eq = charCmp(t, text, pat), found = [];
  const shift = new Map();
  t.alloc(256);
  for (let j = 0; j < m - 1; j++) { shift.set(pat[j], m - 1 - j); t.op('pre'); }
  const ex = { skip: Object.fromEntries(shift) };
  for (let s = 0; s + m <= n;) {
    let j = m - 1;
    while (j >= 0) {
      const ok = eq(s + j, j);
      shot(t, text, pat, s, j, ok, found, ok ? `'${pat[j]}' matches (right to left)` : `mismatch at '${text[s + j]}'`, ex);
      if (!ok) break;
      j--;
    }
    if (j < 0) { found.push(s); shot(t, text, pat, s, -1, true, found, `match at ${s}`, ex); }
    const last = text[s + m - 1];
    const d = shift.get(last) ?? m;
    if (t.record && j >= 0) shot(t, text, pat, s, -1, null, found, `window ends in '${last}': skip ${d}`, ex);
    s += d;
  }
  t.free(256);
  return found;
}
