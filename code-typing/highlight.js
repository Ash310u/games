// Tiny per-language tokenizer: returns one token class per character.
// Classes: kw str com num fn type var pun id ''(whitespace)

const words = (s) => new Set(s.split(/\s+/));

const JS_KW = 'const let var function return if else for of in while switch case default break continue new throw try catch finally async await class extends import export from as typeof void null undefined true false this static';
const CONF = {
  js: { kw: words(JS_KW), line: '//', quotes: '\'"`' },
  ts: { kw: words(`${JS_KW} type interface keyof private public readonly enum implements`), line: '//', quotes: '\'"`' },
  py: { kw: words('def return if elif else for in while with as import from class try except finally yield lambda None True False and or not is pass raise async await'), line: '#', quotes: '\'"' },
  go: { kw: words('func return if else for range var const type struct interface map chan go defer select case default package import nil true false any'), line: '//', quotes: '"`' },
  rs: { kw: words('fn let mut match if else for in while loop return impl trait struct enum use pub mod self Self Some None Ok Err where as move ref true false continue break'), line: '//', quotes: '"' },
  sql: { kw: words('SELECT FROM WHERE JOIN LEFT RIGHT INNER ON AS GROUP BY ORDER LIMIT DESC ASC CREATE TABLE PRIMARY KEY NOT NULL REFERENCES DEFAULT WITH UPDATE SET AND OR RETURNING OVER PARTITION INSERT INTO VALUES CONFLICT DO CASE WHEN THEN ELSE END EXISTS SERIAL INT TEXT TIMESTAMPTZ'), line: '--', quotes: '\'', upper: true },
  sh: { kw: words('for in do done if then fi else elif case esac while until local function echo exit set read printf wait'), line: '#', quotes: '\'"', hashNeedsSpace: true },
};

const isId = (c) => /[A-Za-z0-9_]/.test(c);

export function tokenize(text, lang) {
  const conf = CONF[lang] ?? CONF.js;
  const out = new Array(text.length).fill('');
  const mark = (a, b, cls) => { for (let k = a; k < b; k++) if (text[k] !== '\n') out[k] = /\s/.test(text[k]) && cls !== 'str' && cls !== 'com' ? '' : cls; };
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const eol = text.indexOf('\n', i) === -1 ? text.length : text.indexOf('\n', i);
    if (/\s/.test(c)) { i++; continue; }
    if (text.startsWith(conf.line, i) && (!conf.hashNeedsSpace || i === 0 || /\s/.test(text[i - 1]))) {
      mark(i, eol, 'com'); i = eol; continue;
    }
    if (conf.quotes.includes(c)) {
      let j = i + 1;
      while (j < eol && text[j] !== c) j += text[j] === '\\' ? 2 : 1;
      j = Math.min(j + 1, eol);
      mark(i, j, 'str'); i = j; continue;
    }
    if (/[0-9]/.test(c) && !isId(text[i - 1] ?? '')) {
      let j = i;
      while (j < eol && /[0-9a-fA-Fx._]/.test(text[j])) j++;
      mark(i, j, 'num'); i = j; continue;
    }
    if (c === '$' && lang === 'sh') {
      let j = i + 1;
      while (j < eol && /[A-Za-z0-9_#@?]/.test(text[j])) j++;
      mark(i, j, 'var'); i = j; continue;
    }
    if (c === '@' && lang === 'py') {
      let j = i + 1;
      while (j < eol && isId(text[j])) j++;
      mark(i, j, 'fn'); i = j; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < eol && isId(text[j])) j++;
      const w = text.slice(i, j);
      const next = text[j];
      let cls = 'id';
      if (conf.kw.has(conf.upper ? w.toUpperCase() : w)) cls = 'kw';
      else if (next === '(' || (lang === 'rs' && next === '!')) cls = 'fn';
      else if (/^[A-Z]/.test(w)) cls = 'type';
      mark(i, j, cls); i = j; continue;
    }
    out[i] = 'pun';
    i++;
  }
  return out;
}
