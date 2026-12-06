/**
 * The instrumented engine. Every algorithm implementation reports what it does
 * to a Tracer: operation counts (op), auxiliary memory (alloc/free, peak),
 * recursion depth (enter/exit) and, when recording, footage frames (snap).
 * All evidence numbers in the game come from these counters.
 */
export class Tracer {
  constructor({ record = false, maxFrames = 160, seed = 1, keep = false } = {}) {
    this.ops = Object.create(null);
    this.aux = 0;
    this.peak = 0;
    this.depth = 0;
    this.maxDepth = 0;
    this.record = record;
    this.frames = [];
    this.maxFrames = maxFrames;
    this.rng = makeRng(seed);
    // optional event log for fingerprints (e.g. which indices were probed)
    this.keep = keep;
    this.log = [];
  }
  op(kind, n = 1) { this.ops[kind] = (this.ops[kind] || 0) + n; }
  get(kind) { return this.ops[kind] || 0; }
  total(kinds) {
    let s = 0;
    for (const k of kinds ?? Object.keys(this.ops)) s += this.ops[k] || 0;
    return s;
  }
  alloc(n = 1) { this.aux += n; if (this.aux > this.peak) this.peak = this.aux; }
  free(n = 1) { this.aux -= n; }
  enter() { if (++this.depth > this.maxDepth) this.maxDepth = this.depth; }
  exit() { this.depth--; }
  note(ev) { if (this.keep) this.log.push(ev); }
  /** Push a footage frame (callers check `t.record` first so hot loops stay cheap). */
  snap(frame) { if (this.frames.length < this.maxFrames) this.frames.push(frame); }
}

/** Small deterministic PRNG (mulberry32) so every measured run can be repeated exactly. */
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rng, n) => Math.floor(rng() * n);
export function shuffleWith(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
