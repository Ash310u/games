import { Tracer, makeRng, randInt } from '../engine/tracer.js';
import { fmt } from '../engine/classify.js';
import { timingLab, memoryLab, memo, bucket } from './common.js';

const KINDS = [['cmp', 'char compares'], ['hash', 'hash steps'], ['pre', 'table steps']];
const rstr = (n, rng, al) => Array.from({ length: n }, () => al[randInt(rng, al.length)]).join('');
const exec = (algo) => ({ text, pat }, t) => algo.run(text, pat, t);
const plant = (n, m, al) => (_, rng) => {
  const text = rstr(n, rng, al);
  const at = randInt(rng, n - m);
  return { text, pat: text.slice(at, at + m) };
};

const LOAD = (text, pat) => () => ({ text, pat });
const EXP = {
  aaab: (n) => LOAD('a'.repeat(n), `${'a'.repeat(15)}b`),
  baaa: (n) => LOAD('a'.repeat(n), `b${'a'.repeat(15)}`),
  everywhere: (n) => LOAD('a'.repeat(n), 'a'.repeat(16)),
  english: (n) => plant(n, 12, 'abcdefghijklmnopqrstuvwxyz'),
};

export const stringDomain = {
  id: 'string',
  unit: 'character comparisons (+ hash / table steps)',

  footage(algo, rng) {
    const pats = ['abab', 'aaba', 'abca', 'abac', 'aabc'];
    const pat = pats[randInt(rng, pats.length)];
    let text = rstr(18, rng, 'abc');
    const at = 4 + randInt(rng, 10);
    text = text.slice(0, at) + pat + text.slice(at + pat.length);
    text = text.slice(0, 18);
    const t = new Tracer({ record: true, maxFrames: 220 });
    const found = algo.run(text, pat, t, algo.id === 'rabinKarp' ? { mod: 97 } : undefined);
    return { kind: 'text', frames: t.frames, note: `pattern "${pat}" · matches at ${found.join(', ') || 'none'}${algo.id === 'rabinKarp' ? ' · hash mod 97 for the camera' : ''}` };
  },

  timing(algo) {
    return memo(`${algo.id}:timing`, () => ({ ...timingLab({ exec: exec(algo), make: (n, rng) => { const text = rstr(n, rng, 'abcd'); const pat = 'dabcadbc'; const at = n >> 1; return { text: text.slice(0, at) + pat + text.slice(at + 8), pat }; }, sizes: [1000, 2000, 4000], kinds: KINDS, sizeLabel: 'text length' }), perRun: 'random text over a–d, 8-letter pattern' }));
  },

  memory(algo) {
    // the text never needs copying; what grows is anything sized by the pattern
    return memo(`${algo.id}:memory`, () => memoryLab({ exec: exec(algo), make: (m, rng) => plant(2000, m, 'abcd')(0, rng), sizes: [8, 16, 32], sizeLabel: 'pattern length m' }));
  },

  fingerprints(algo) {
    return memo(`${algo.id}:fp`, () => {
      const t = new Tracer({ keep: true });
      algo.run('abababcabababab'.repeat(4), 'abab', t);
      let back = 0, rtl = 0;
      for (let i = 1; i < t.log.length; i++) {
        const [ti, pj] = t.log[i], [ti0, pj0] = t.log[i - 1];
        if (ti < ti0) back++;
        if (ti === ti0 - 1 && pj === pj0 - 1) rtl++;
      }
      return [
        { id: 'hashing', label: 'Uses hashing', value: t.get('hash') > 0, yes: 'HASHING', no: 'NO HASHING', detail: t.get('hash') ? `${fmt(t.get('hash'))} hash computations` : 'no hashes computed' },
        { id: 'backtracks', label: 'Re-reads text', value: back > 0, yes: 'BACKS UP', no: 'NEVER BACKS UP', detail: back ? `stepped back in the text ${back} times` : 'the text pointer only ever moved forward' },
        { id: 'rightToLeft', label: 'Right to left', value: rtl > 0, yes: 'RIGHT TO LEFT', no: 'LEFT TO RIGHT', detail: rtl ? 'checks each window from its last letter backwards' : 'checks each window from its first letter' },
        { id: 'preprocess', label: 'Preprocesses pattern', value: t.get('pre') > 0, yes: 'BUILDS A TABLE', no: 'NO TABLE', detail: t.get('pre') ? `${t.get('pre')} steps studying the pattern first` : 'went straight at the text' },
      ];
    });
  },

  experiments: [
    { id: 'aaab', label: 'Text "aaaa…", pattern "aaa…ab"', desc: 'almost-matches everywhere (m = 16)' },
    { id: 'baaa', label: 'Text "aaaa…", pattern "baa…a"', desc: 'the mismatch hides at the front' },
    { id: 'everywhere', label: 'Pattern occurs everywhere', desc: 'text "aaaa…", pattern "aaa…a"' },
    { id: 'english', label: 'Long pattern, 26 letters', desc: '12-letter pattern in random a–z text' },
  ],

  interrogate(algo, id) {
    return memo(`${algo.id}:x:${id}`, () => {
      const lab = timingLab({ exec: exec(algo), make: (n, rng) => EXP[id](n)(n, rng), sizes: [1000, 2000, 4000], kinds: KINDS, sizeLabel: 'text length' });
      const per = lab.rows[2].total / 4000;
      const cls = bucket(per, [[0.8, 'skims'], [3.5, 'steady'], [Infinity, 'grinds']]);
      return { ...lab, per, cls, verdict: `${per.toFixed(2)} steps per text character (${cls})` };
    });
  },
};
