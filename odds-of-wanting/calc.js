// The roll: a fresh random seed, mixed with the far-end decimals of a few
// random divisions, pushed through a chain of prime arithmetic and squeezed
// into 0..100. Every line shown on screen is the real working.
import { digest } from './message.js';

const SMALL = [31n, 37n, 53n, 97n, 131n, 257n, 521n, 1031n, 6151n, 7919n];
const BIG = [9973n, 15485863n, 104729n, 611953n, 1299709n, 32452843n, 86028121n];
const ADD = [17n, 101n, 1009n, 10007n, 65537n];
const SHIFT = [3n, 5n, 7n, 11n, 13n];

const any = (list) => list[Math.floor(Math.random() * list.length)];

/** 1 234 567: spaces between thousands so long numbers stay readable. */
export const fmt = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** 32 unpredictable bits from the browser. */
function noise() {
  const buf = new Uint32Array(1);
  try { crypto.getRandomValues(buf); } catch { buf[0] = Math.floor(Math.random() * 2 ** 32); }
  return buf[0];
}

/** The browser's noise, stirred with the clock. */
function seed() {
  const n = noise();
  const clock = BigInt(Math.floor(performance.now() * 1000) % 65521);
  return (BigInt(n) ^ (clock << 9n)) + 65537n;
}

const OPS = {
  mul: (x) => { const p = any(SMALL); return { x: x * p, text: `× ${p}`, prime: true }; },
  mod: (x) => { const p = any(BIG.filter((b) => b < x)) || 9973n; return { x: x % p, text: `mod ${fmt(p)}`, prime: true }; },
  xor: (x) => { const s = any(SHIFT); return { x: x ^ (x << s), text: `xor (x « ${s})` }; },
  add: (x) => { const p = any(ADD); return { x: x + p, text: `+ ${fmt(p)}`, prime: true }; },
  // Squaring only small numbers keeps every line short enough for a phone.
  sq: (x) => (x < 100000000n ? { x: x * x, text: 'squared' } : OPS.mul(x)),
};

const PLACES = 12; // decimals worked out for each division
const TAIL = 6; // how many of the far-end digits are kept
const CHUNK = 3; // digits taken from each tail per turn when weaving
const group = (digits) => digits.replace(/(\d{3})(?=\d)/g, '$1 ');

/**
 * Divide two fresh random numbers and keep the far end of the decimals,
 * where the digits are the least predictable. Exact long division, no floats.
 */
function fraction() {
  let a = 10007 + (noise() % 89989);
  let b = 10007 + (noise() % 89989);
  if (a === b) b += 2;
  if (a > b) [a, b] = [b, a];
  const digits = ((BigInt(a) * 10n ** BigInt(PLACES)) / BigInt(b)).toString().padStart(PLACES, '0');
  const tail = digits.slice(-TAIL);
  return { tail, step: { text: `${fmt(a)} ÷ ${fmt(b)}`, lead: `.${group(digits.slice(0, -TAIL))} `, value: group(tail) } };
}

/** Deal the tails out in turn, three digits at a time, into one long number. */
function weave(tails) {
  let out = '';
  for (let at = 0; at < TAIL; at += CHUNK) for (const t of tails) out += t.slice(at, at + CHUNK);
  return out;
}

/** Cut the digits at a random point and swap the halves, then read them backwards. */
function smash(digits) {
  const cut = 1 + (noise() % (digits.length - 1));
  return { cut, digits: [...(digits.slice(cut) + digits.slice(0, cut))].reverse().join('') };
}

/**
 * One roll, stirred by `message` when one is typed. Returns the steps in order and the final yes percentage.
 * A step is `{ text, prime, lead, value }`; `value` is the number after that
 * step and `lead` is a dimmed part shown before it.
 */
export function roll(message = '') {
  let x = seed();
  const said = digest(message);
  const steps = [...(said ? said.steps : []), { text: 'seed ← noise + clock', value: fmt(x) }];
  if (said) {
    // Layer zero: the typed message, boiled down to a number, stirs the seed.
    x = (x * 65537n) ^ said.value;
    steps.push({ text: '× 65 537 xor message', value: fmt(x) });
  }
  const push = (op) => {
    const r = OPS[op](x);
    x = r.x;
    steps.push({ text: r.text, prime: r.prime, value: fmt(x) });
  };
  const say = (text, value) => steps.push({ text, value });

  // Layer one: decimal tails of two to four divisions, woven and smashed together.
  const tails = [];
  const pairs = 2 + (noise() % 3);
  for (let i = 0; i < pairs; i += 1) {
    const f = fraction();
    tails.push(f.tail);
    steps.push(f.step);
  }
  const woven = weave(tails);
  say(`weave ${CHUNK} by ${CHUNK}`, group(woven));
  const hit = smash(woven);
  say(`cut ${hit.cut} + flip`, group(hit.digits));
  x ^= BigInt(hit.digits);
  say('xor running total', fmt(x));
  push('mod');

  // Layer two: prime arithmetic.
  const rounds = 1 + Math.floor(Math.random() * 2);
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
