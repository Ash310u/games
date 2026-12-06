// Word-level comparison of what was typed against the sentence.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const NUM = new Map([...ONES.map((w, i) => [w, i]), ...TENS.map((w, i) => [w, i * 10]).filter(([w]) => w)]);

const keyOf = (raw) => raw.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]/g, '');

/**
 * Split text into words: [{ raw, key }]. Spelled-out numbers ("forty two",
 * "two hundred and fifty") collapse into one token whose key is the digits.
 */
export function tokenize(text) {
  const words = text.split(/[\s\-–—]+/).filter(Boolean).map((raw) => ({ raw, key: keyOf(raw) })).filter((w) => w.key);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    if (!NUM.has(words[i].key) && words[i].key !== 'hundred') { out.push(words[i]); continue; }
    let total = 0, cur = 0, j = i, used = false;
    while (j < words.length) {
      const k = words[j].key;
      if (NUM.has(k)) {
        const v = NUM.get(k);
        // "twenty five" adds; "five five" would be two numbers, so stop there.
        if (used && !(cur % 100 >= 20 && cur % 10 === 0 && v < 10) && !(cur % 100 === 0 && cur >= 100 && v < 100)) break;
        cur += v; used = true;
      } else if (k === 'hundred' && used && cur % 100 > 0 && cur < 10) {
        cur *= 100;
      } else if (k === 'and' && cur >= 100 && cur % 100 === 0 && j + 1 < words.length && NUM.has(words[j + 1].key)) {
        // "two hundred and five"
      } else break;
      j++;
    }
    if (!used) { out.push(words[i]); continue; }
    total += cur;
    out.push({ raw: words.slice(i, j).map((w) => w.raw).join(' '), key: String(total) });
    i = j - 1;
  }
  return out;
}

/**
 * Align typed words with expected words (word-level edit distance).
 * Returns ops: { type: 'ok'|'sub'|'miss'|'extra', word?, typed? } in sentence order,
 * where `word` is the expected word as written.
 */
export function compare(expectedText, typedText) {
  const exp = tokenize(expectedText);
  const got = tokenize(typedText);
  const n = exp.length, m = got.length;
  const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const same = exp[i - 1].key === got[j - 1].key;
      d[i][j] = Math.min(d[i - 1][j - 1] + (same ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
    }
  }
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (exp[i - 1].key === got[j - 1].key ? 0 : 1)) {
      const same = exp[i - 1].key === got[j - 1].key;
      ops.push(same ? { type: 'ok', word: exp[i - 1].raw, typed: got[j - 1].raw } : { type: 'sub', word: exp[i - 1].raw, key: exp[i - 1].key, typed: got[j - 1].raw });
      i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      ops.push({ type: 'miss', word: exp[i - 1].raw, key: exp[i - 1].key }); i--;
    } else {
      ops.push({ type: 'extra', typed: got[j - 1].raw }); j--;
    }
  }
  ops.reverse();
  const ok = ops.filter((o) => o.type === 'ok').length;
  const extra = ops.filter((o) => o.type === 'extra').length;
  const accuracy = n + extra ? Math.round((ok / (n + extra)) * 100) : 0;
  return { ops, accuracy, ok, total: n };
}
