// The roll: a fresh random seed pushed through a chain of prime arithmetic,
// then squeezed into 0..100. Every line shown on screen is the real working.
const SMALL = [31n, 37n, 53n, 97n, 131n, 257n, 521n, 1031n, 6151n, 7919n];
const BIG = [9973n, 15485863n, 104729n, 611953n, 1299709n, 32452843n, 86028121n];
const ADD = [17n, 101n, 1009n, 10007n, 65537n];
const SHIFT = [3n, 5n, 7n, 11n, 13n];

const any = (list) => list[Math.floor(Math.random() * list.length)];

/** 1 234 567: spaces between thousands so long numbers stay readable. */
export const fmt = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** 32 unpredictable bits from the browser, stirred with the clock. */
function seed() {
  const buf = new Uint32Array(1);
  try { crypto.getRandomValues(buf); } catch { buf[0] = Math.floor(Math.random() * 2 ** 32); }
  const clock = BigInt(Math.floor(performance.now() * 1000) % 65521);
  return (BigInt(buf[0]) ^ (clock << 9n)) + 65537n;
}

const OPS = {
  mul: (x) => { const p = any(SMALL); return { x: x * p, text: `× ${p}`, prime: true }; },
  mod: (x) => { const p = any(BIG.filter((b) => b < x)) || 9973n; return { x: x % p, text: `mod ${fmt(p)}`, prime: true }; },
  xor: (x) => { const s = any(SHIFT); return { x: x ^ (x << s), text: `xor (x « ${s})` }; },
  add: (x) => { const p = any(ADD); return { x: x + p, text: `+ ${fmt(p)}`, prime: true }; },
  // Squaring only small numbers keeps every line short enough for a phone.
  sq: (x) => (x < 100000000n ? { x: x * x, text: 'squared' } : OPS.mul(x)),
};

/**
 * One roll. Returns the steps in order and the final yes percentage.
 * A step is `{ text, prime, value }`; `value` is the number after that step.
 */
export function roll() {
  let x = seed();
  const steps = [{ text: 'seed ← noise + clock', value: fmt(x) }];
  const push = (op) => {
    const r = OPS[op](x);
    x = r.x;
    steps.push({ text: r.text, prime: r.prime, value: fmt(x) });
  };
  const rounds = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < rounds; i += 1) {
    push(any(['mul', 'mul', 'xor', 'sq']));
    if (Math.random() < 0.4) push(any(['add', 'xor']));
    push('mod');
  }
  // Stretch once more so the last squeeze has plenty of digits to chew on.
  push('mul');
  push('add');
  const yes = Number(x % 101n);
  steps.push({ text: 'mod 101', prime: true, value: String(yes), last: true });
  return { steps, yes, no: 100 - yes };
}
