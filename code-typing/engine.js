// Character-by-character typing engine for code. A run is a small mutable
// object kept in a ref; the UI re-renders from it after each key.

// Per-position status codes.
export const PEND = 0, OK = 1, BAD = 2, AUTO = 3;

// Multi-char operators are tracked as one "trouble" key.
const DIGRAPHS = new Set(['=>', '->', ':=', '::', '==', '!=', '>=', '<=', '&&', '||', '${', '?.', '??', '<-', '+=', '**', '|>', '&>', '>&', '[@', '#[']);
const SYMBOL = /[^A-Za-z0-9\s]/;
const MAX_GAP = 3000; // pauses longer than this are ignored for timing

function keyFor(text, i) {
  const c = text[i];
  if (!SYMBOL.test(c)) return c;
  if (DIGRAPHS.has(text.slice(i - 1, i + 1)) && i > 0) return text.slice(i - 1, i + 1);
  if (DIGRAPHS.has(text.slice(i, i + 2))) return text.slice(i, i + 2);
  return c;
}

function indentUnit(text) {
  let u = 0;
  for (const l of text.split('\n')) {
    const n = l.match(/^ */)[0].length;
    if (n && (!u || n < u)) u = n;
  }
  return u || 4;
}

export function createRun(snippet) {
  const text = snippet.code;
  return {
    snippet, text, st: new Uint8Array(text.length), pos: 0, unit: indentUnit(text),
    keys: 0, errors: 0, correct: 0, bad: 0, missPos: -1,
    startAt: 0, lastAt: 0, endAt: 0, hits: [], errs: {},
  };
}

function stamp(run, now) {
  if (!run.startAt) { run.startAt = now; run.lastAt = now; }
  const ms = now - run.lastAt;
  run.lastAt = now;
  run.keys++;
  return ms;
}

function finish(run, strict, now) {
  if (run.pos >= run.text.length && (!strict || run.bad === 0)) { run.endAt = now; return true; }
  return false;
}

/**
 * Type one character ('\n' for Enter).
 * Returns 'ok' | 'bad' | 'miss' (counted error, no advance) | 'blocked' | 'done' | null.
 */
export function typeChar(run, ch, strict, now) {
  if (run.endAt || run.pos >= run.text.length) return null;
  if (strict && run.bad) return 'blocked';
  const exp = run.text[run.pos];
  const ms = stamp(run, now);
  const k = keyFor(run.text, run.pos);
  if (ch === exp) {
    run.missPos = -1;
    run.st[run.pos++] = OK;
    run.correct++;
    if (ms > 0 && ms < MAX_GAP) run.hits.push({ k, ms });
    if (exp === '\n') while (run.text[run.pos] === ' ') run.st[run.pos++] = AUTO;
    return finish(run, strict, now) ? 'done' : 'ok';
  }
  run.errors++;
  run.errs[k] = (run.errs[k] || 0) + 1;
  // Newlines are never skipped or invented: line structure always stays intact.
  if (exp === '\n' || ch === '\n') { run.missPos = run.pos; return 'miss'; }
  run.missPos = -1;
  run.st[run.pos++] = BAD;
  run.bad++;
  return finish(run, strict, now) ? 'done' : 'bad';
}

/** Tab fills indentation only where the snippet has a run of spaces. */
export function typeTab(run, strict, now) {
  if (run.endAt || (strict && run.bad)) return null;
  const { text } = run;
  let len = 0;
  while (text[run.pos + len] === ' ') len++;
  if (len < 2) return 'nope';
  const col = run.pos - (text.lastIndexOf('\n', run.pos - 1) + 1);
  const take = Math.min(len, run.unit - (col % run.unit));
  stamp(run, now);
  run.missPos = -1;
  for (let k = 0; k < take; k++) run.st[run.pos++] = OK;
  run.correct += take;
  return finish(run, strict, now) ? 'done' : 'ok';
}

/** One step back; auto-filled indentation is removed together with its newline. */
function stepBack(run) {
  let p = run.pos - 1;
  while (p > 0 && run.st[p] === AUTO) run.st[p--] = PEND;
  if (run.st[p] === OK) run.correct--;
  else if (run.st[p] === BAD) run.bad--;
  run.st[p] = PEND;
  run.pos = p;
}

export function backspace(run, word) {
  if (run.endAt || run.pos === 0) return false;
  run.missPos = -1;
  const w = (c) => /\w/.test(c ?? '');
  stepBack(run);
  while (word && run.pos > 0 && w(run.text[run.pos]) && w(run.text[run.pos - 1])) stepBack(run);
  return true;
}

export function elapsed(run, now) {
  if (!run?.startAt) return 0;
  return (run.endAt || now) - run.startAt;
}

export const wpmOf = (chars, ms) => (ms > 0 ? (chars / 5) / (ms / 60000) : 0);
export const accOf = (keys, errors) => (keys ? (keys - errors) / keys : 1);

const median = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/** Per-snippet result with a per-key breakdown: n hits, ms total, errors, slow hits. */
export function finalize(run) {
  const ms = run.endAt - run.startAt;
  const med = median(run.hits.map((h) => h.ms));
  const slowAt = Math.max(med * 2.2, med + 250);
  const chars = {};
  const get = (k) => (chars[k] ||= { n: 0, ms: 0, err: 0, slow: 0 });
  for (const h of run.hits) {
    const s = get(h.k);
    s.n++; s.ms += h.ms;
    if (h.ms > slowAt) s.slow++;
  }
  for (const [k, n] of Object.entries(run.errs)) get(k).err += n;
  return {
    title: run.snippet.title, lang: run.snippet.lang, ms,
    keys: run.keys, errors: run.errors, correct: run.correct,
    wpm: wpmOf(run.correct, ms), acc: accOf(run.keys, run.errors), chars,
  };
}

export function mergeChars(into, from) {
  for (const [k, s] of Object.entries(from)) {
    const t = (into[k] ||= { n: 0, ms: 0, err: 0, slow: 0 });
    t.n += s.n; t.ms += s.ms; t.err += s.err; t.slow += s.slow;
  }
  return into;
}

export function summarize(results) {
  const tot = results.reduce((a, r) => ({
    ms: a.ms + r.ms, keys: a.keys + r.keys, errors: a.errors + r.errors, correct: a.correct + r.correct,
  }), { ms: 0, keys: 0, errors: 0, correct: 0 });
  const chars = results.reduce((a, r) => mergeChars(a, r.chars), {});
  return { ...tot, wpm: wpmOf(tot.correct, tot.ms), acc: accOf(tot.keys, tot.errors), chars };
}

/** Symbols ranked by trouble: errors weigh double, slow hits count once. */
export function troubleList(chars, limit = 6) {
  return Object.entries(chars)
    .filter(([k]) => SYMBOL.test(k))
    .map(([k, s]) => ({ k, ...s, avg: s.n ? s.ms / s.n : 0, score: s.err * 2 + s.slow }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.avg - a.avg)
    .slice(0, limit);
}

// Cumulative stats in localStorage.
const TROUBLE_KEY = 'code_typing_trouble';
const TOTALS_KEY = 'code_typing_totals';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function loadHistory() {
  return { chars: read(TROUBLE_KEY, {}), totals: read(TOTALS_KEY, { snippets: 0, correct: 0, ms: 0 }) };
}

export function saveResult(result) {
  const h = loadHistory();
  localStorage.setItem(TROUBLE_KEY, JSON.stringify(mergeChars(h.chars, result.chars)));
  localStorage.setItem(TOTALS_KEY, JSON.stringify({
    snippets: h.totals.snippets + 1, correct: h.totals.correct + result.correct, ms: h.totals.ms + result.ms,
  }));
}
