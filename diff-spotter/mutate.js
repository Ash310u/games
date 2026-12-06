// Lexer, mutation engine and character diff for Diff Spotter. Pure functions only.

const JS_KW = 'function const let var return for of in if else throw new async await try catch null undefined true false this class private get set export import from type interface while continue break typeof do switch case default void';
const KEYWORDS = {
  js: new Set(JS_KW.split(' ')),
  ts: new Set(`${JS_KW} number string boolean`.split(' ')),
  py: new Set('def return for in if elif else not is None True False and or async await with as continue break class self raise import from while lambda pass yield'.split(' ')),
  go: new Set('func return for range if else var go defer chan struct type nil true false int string bool package import map make len append continue break switch case default error'.split(' ')),
};
// Library names that a "renamed identifier" mutation should leave alone.
const BUILTINS = new Set('console Math Date String Number Error Map Set Promise JSON document Object Array Record Request Response length push pop shift unshift slice splice map filter find every some includes split join trim keys values get has min max now fetch json ok status headers os environ lower upper strip append add sum len sorted set range print fmt http strings sync time json store db sleep'.split(' '));

/** Split a line into tokens: { text, kind } with kind in kw|str|com|num|fn|type|id|op. */
export function lex(line, lang) {
  const out = [];
  const comment = lang === 'py' ? '#' : '//';
  let i = 0;
  let prevSig = '';
  const push = (text, kind) => { out.push({ text, kind }); if (text.trim()) prevSig = text.trim().slice(-1); };
  while (i < line.length) {
    const ch = line[i];
    if (line.startsWith(comment, i)) { push(line.slice(i), 'com'); break; }
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < line.length && line[j] !== ch) j += line[j] === '\\' ? 2 : 1;
      push(line.slice(i, j + 1), 'str');
      i = j + 1;
      continue;
    }
    // JS regex literal: a slash where an expression may start.
    if (ch === '/' && (lang === 'js' || lang === 'ts') && (prevSig === '' || '(,=:[!&|?{};'.includes(prevSig))) {
      let j = i + 1;
      while (j < line.length && line[j] !== '/') j += line[j] === '\\' ? 2 : 1;
      while (j + 1 < line.length && /[a-z]/.test(line[j + 1])) j++;
      push(line.slice(i, j + 1), 'str');
      i = j + 1;
      continue;
    }
    const word = /^[A-Za-z_$][\w$]*/.exec(line.slice(i));
    if (word) {
      const w = word[0];
      const after = line[i + w.length];
      let kind = 'id';
      if (KEYWORDS[lang].has(w)) kind = 'kw';
      else if (after === '(') kind = 'fn';
      else if (/^[A-Z]/.test(w)) kind = 'type';
      push(w, kind);
      i += w.length;
      continue;
    }
    const num = /^\d+(\.\d+)?/.exec(line.slice(i));
    if (num) { push(num[0], 'num'); i += num[0].length; continue; }
    let j = i + 1;
    while (j < line.length && !/[\w$"'`/#]/.test(line[j])) j++;
    push(line.slice(i, j), 'op');
    i = j;
  }
  return out;
}

/** The line with strings, regexes and comments blanked out (same length), so code rules skip them. */
function maskOf(tokens) {
  return tokens.map((t) => (t.kind === 'str' || t.kind === 'com' ? '\u0001'.repeat(t.text.length) : t.text)).join('');
}

const at = (line, idx, len, repl) => line.slice(0, idx) + repl + line.slice(idx + len);

/** Every match of re in the masked line, rewritten by fn(match) → replacement. */
const swaps = (re, fn) => (line, mask) =>
  [...mask.matchAll(re)].map((m) => at(line, m.index, m[0].length, fn(m))).filter((l) => l !== line);

const flip = (pairs) => {
  const map = {};
  pairs.forEach(([a, b]) => { map[a] = b; map[b] = a; });
  return map;
};
const ARITH = flip([['+', '-'], ['*', '/'], ['+=', '-='], ['++', '--']]);
const METHODS = flip([
  ['min', 'max'], ['push', 'unshift'], ['pop', 'shift'], ['slice', 'splice'], ['floor', 'ceil'],
  ['startsWith', 'endsWith'], ['some', 'every'], ['toLowerCase', 'toUpperCase'], ['lower', 'upper'],
  ['ToUpper', 'ToLower'], ['json', 'text'], ['setTimeout', 'setInterval'], ['strip', 'rstrip'],
  ['querySelector', 'querySelectorAll'], ['get', 'set'], ['Add', 'Done'], ['sum', 'len'], ['split', 'rsplit'],
]);
const METHOD_RE = new RegExp(`\\b(${Object.keys(METHODS).join('|')})(?=\\()`, 'g');

/** Identifier tokens with their start index. */
function idents(tokens) {
  const out = [];
  let pos = 0;
  tokens.forEach((t, k) => {
    if (t.kind === 'id' || t.kind === 'fn' || t.kind === 'type') {
      out.push({ ...t, pos, prev: tokens[k - 1]?.text.slice(-1) ?? '', next: tokens[k + 1]?.text[0] ?? '' });
    }
    pos += t.text.length;
  });
  return out;
}

/** Strings with their start index (quotes included). */
function strings(tokens) {
  const out = [];
  let pos = 0;
  tokens.forEach((t) => {
    if (t.kind === 'str' && /^["'`]/.test(t.text)) out.push({ ...t, pos });
    pos += t.text.length;
  });
  return out;
}

// tier: 1 = obvious, 2 = medium, 3 = single-character / easy to miss.
export const RULES = [
  { id: 'await', label: 'dropped await', tier: 1, langs: 'js ts py', run: swaps(/\bawait /g, () => '') },
  {
    id: 'decl', label: 'declaration swap', tier: 1, langs: 'js ts go',
    run: (line, mask, lang) => (lang === 'go'
      ? swaps(/ := /g, () => ' = ')(line, mask)
      : swaps(/\b(let|const)\b/g, (m) => (m[0] === 'let' ? 'const' : 'let'))(line, mask)),
  },
  {
    id: 'args', label: 'swapped args', tier: 1, langs: 'js ts py go',
    run: (line, mask) => [...mask.matchAll(/\(([\w.]+), ([\w.]+)(?=[,)])/g)]
      .filter((m) => m[1] !== m[2] && m[1] !== 'self')
      .map((m) => at(line, m.index, m[0].length, `(${m[2]}, ${m[1]}`)),
  },
  { id: 'method', label: 'method swap', tier: 1, langs: 'js ts py go', run: swaps(METHOD_RE, (m) => METHODS[m[0]]) },
  {
    id: 'bool', label: 'boolean flip', tier: 1, langs: 'js ts py go',
    run: swaps(/\b(true|false|True|False)\b/g, (m) => ({ true: 'false', false: 'true', True: 'False', False: 'True' })[m[0]]),
  },
  {
    id: 'logic', label: 'logic flip', tier: 2, langs: 'js ts py go',
    run: swaps(/(?<= )(&&|\|\||and|or)(?= )/g, (m) => ({ '&&': '||', '||': '&&', and: 'or', or: 'and' })[m[0]]),
  },
  {
    id: 'equality', label: 'operator flip', tier: 2, langs: 'js ts py go',
    run: swaps(/(?<= )(===|!==|==|!=)(?= )/g, (m) => ({ '===': '!==', '!==': '===', '==': '!=', '!=': '==' })[m[0]]),
  },
  {
    id: 'arith', label: 'operator flip', tier: 2, langs: 'js ts py go',
    run: (line, mask) => [
      ...swaps(/(?<= )(\+=|-=|\+|-|\*|\/)(?= )/g, (m) => ARITH[m[0]])(line, mask),
      ...swaps(/\+\+|--/g, (m) => ARITH[m[0]])(line, mask),
    ],
  },
  {
    id: 'number', label: 'off-by-one', tier: 2, langs: 'js ts py go',
    run: (line, mask) => [...mask.matchAll(/(?<![\w.])\d+(?![\w])/g)].flatMap((m) => {
      const n = Number(m[0]);
      const neg = mask[m.index - 1] === '-';
      return [n + 1, ...(n > (neg ? 1 : 0) ? [n - 1] : [])].map((v) => at(line, m.index, m[0].length, String(v)));
    }),
  },
  {
    id: 'not', label: 'missing !', tier: 2, langs: 'js ts go',
    run: swaps(/!(?=[\w(])/g, () => ''),
  },
  { id: 'notpy', label: 'missing not', tier: 2, langs: 'py', run: swaps(/(?<=[ (])not (?!in )/g, () => '') },
  {
    id: 'rename', label: 'renamed identifier', tier: 2, langs: 'js ts py go',
    run: (line, mask, lang, tokens) => renameAll(line, tokens),
  },
  {
    id: 'string', label: 'string edit', tier: 2, langs: 'js ts py go',
    run: (line, mask, lang, tokens) => strings(tokens).flatMap((s) => {
      const out = [];
      // Leave template interpolations alone: those are code, not text.
      const body = s.text.slice(1, -1).replace(/\$\{[^}]*\}/g, (m) => '\u0001'.repeat(m.length));
      for (let i = 0; i < body.length - 1; i++) {
        if (/[a-z]/.test(body[i]) && /[a-z]/.test(body[i + 1]) && body[i] !== body[i + 1]) {
          out.push(at(line, s.pos + 1 + i, 2, body[i + 1] + body[i]));
        }
      }
      return out;
    }),
  },
  {
    id: 'compare', label: 'boundary flip', tier: 3, langs: 'js ts py go',
    run: swaps(/(?<= )(<=|>=|<|>)(?= )/g, (m) => ({ '<': '<=', '<=': '<', '>': '>=', '>=': '>' })[m[0]]),
  },
  {
    id: 'typo', label: 'typo', tier: 3, langs: 'js ts py go',
    run: (line, mask, lang, tokens) => idents(tokens).filter((t) => t.text.length >= 5).flatMap((t) => {
      const w = t.text;
      const out = [];
      for (let i = 1; i < w.length - 2; i++) {
        if (/[a-z]/.test(w[i]) && /[a-z]/.test(w[i + 1]) && w[i] !== w[i + 1]) {
          out.push(at(line, t.pos, w.length, w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)));
        }
      }
      return out;
    }),
  },
  {
    id: 'case', label: 'case change', tier: 3, langs: 'js ts py go',
    run: (line, mask, lang, tokens) => idents(tokens).flatMap((t) => {
      const w = t.text;
      const out = [];
      if (/Id$/.test(w)) out.push(at(line, t.pos, w.length, `${w.slice(0, -2)}ID`));
      for (let i = 1; i < w.length; i++) {
        if (/[A-Z]/.test(w[i]) && /[a-z]/.test(w[i - 1])) {
          out.push(at(line, t.pos, w.length, w.slice(0, i) + w[i].toLowerCase() + w.slice(i + 1)));
        }
      }
      return out;
    }),
  },
  {
    id: 'punct', label: 'punctuation', tier: 3, langs: 'js ts py',
    run: (line, mask, lang, tokens) => {
      const out = [];
      if (lang !== 'py' && /;$/.test(mask)) out.push(line.slice(0, -1));
      strings(tokens).forEach((s) => {
        const q = s.text[0];
        if (q === '`' || s.text.includes(q === '"' ? "'" : '"')) return;
        const r = q === '"' ? "'" : '"';
        out.push(at(line, s.pos, s.text.length, r + s.text.slice(1, -1) + r));
      });
      return out;
    },
  },
];

/** Plural/singular flip of each plain lowercase identifier: user ↔ users. */
function renameAll(line, tokens) {
  return idents(tokens)
    .filter((t) => t.kind === 'id' && t.prev !== '.' && /^[a-z]\w{2,}$/.test(t.text) && !BUILTINS.has(t.text))
    .map((t) => {
      const w = t.text;
      if (/s$/.test(w)) return /(ss|us|is)$/.test(w) || w.length < 4 ? null : at(line, t.pos, w.length, w.slice(0, -1));
      return at(line, t.pos, w.length, `${w}s`);
    })
    .filter(Boolean);
}

/** All possible one-line mutations of a snippet: [{ line, text, rule }]. */
export function candidates(snippet) {
  const out = [];
  snippet.lines.forEach((line, i) => {
    if (!line.trim()) return;
    const tokens = lex(line, snippet.lang);
    const mask = maskOf(tokens);
    RULES.forEach((rule) => {
      if (!rule.langs.split(' ').includes(snippet.lang)) return;
      const seen = new Set();
      rule.run(line, mask, snippet.lang, tokens).forEach((text) => {
        if (text === line || seen.has(text)) return;
        seen.add(text);
        out.push({ line: i, text, rule });
      });
    });
  });
  return out;
}

/** Common prefix/suffix diff: the changed range [from, to) on each side. */
export function charDiff(a, b) {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  return { a: [p, a.length - s], b: [p, b.length - s] };
}
