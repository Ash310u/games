// Tiny single-line syntax highlighter for the snippet languages.
// Returns [{ t: kind, v: text }] where kind is one of: com str num kw fn type pun id ws.

const KW = {
  js: 'async await break case catch class const continue default else export extends false finally for from function if import in instanceof interface let new null of return switch this throw true try type typeof undefined var while',
  py: 'and as async await class def elif else except False for from global if import in is lambda None not or pass raise return self True try while with',
  sql: 'AND AS ASC BETWEEN BY COUNT CURRENT_DATE DESC EXISTS FROM GROUP HAVING IN IS JOIN LEFT LIKE LIMIT NOT NULL ON OR ORDER SELECT SET SUM UPDATE WHERE true false',
};
KW.ts = KW.js;
const KW_SETS = Object.fromEntries(Object.entries(KW).map(([k, v]) => [k, new Set(v.split(' '))]));

const COMMENT = { js: '//.*', ts: '//.*', py: '#.*', sql: '--.*' };
const STR = `'(?:\\\\.|[^'\\\\])*'|"(?:\\\\.|[^"\\\\])*"|\`(?:\\\\.|[^\`\\\\])*\``;
const RES = Object.fromEntries(Object.keys(COMMENT).map((lang) => [
  lang,
  new RegExp(`(${COMMENT[lang]})|(${STR})|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_$][\\w$]*)|(\\s+)|(.)`, 'g'),
]));

export function tokenize(line, lang) {
  const re = RES[lang];
  const kw = KW_SETS[lang];
  const out = [];
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(line))) {
    const [all, com, str, num, id, ws] = m;
    let t = 'pun';
    if (com) t = 'com';
    else if (str) t = 'str';
    else if (num) t = 'num';
    else if (ws) t = 'ws';
    else if (id) {
      const rest = line.slice(re.lastIndex);
      if (kw.has(id)) t = 'kw';
      else if (/^\s*\(/.test(rest)) t = 'fn';
      else if (/^[A-Z]/.test(id) && lang !== 'sql') t = 'type';
      else t = 'id';
    }
    const prev = out[out.length - 1];
    if (prev && prev.t === t && (t === 'pun' || t === 'ws')) prev.v += all;
    else out.push({ t, v: all });
  }
  return out;
}
