import { Tracer, makeRng } from '../engine/tracer.js';
import { doublingRatio, growthClass, spaceFit, depthClass } from '../engine/classify.js';

/** Run `exec(input, t)` once on an input built by `make(n, rng)`; returns the tracer. */
export function runOnce(exec, make, n, seed = 7, tracerOpts = {}) {
  const rng = makeRng(seed + n);
  const input = make(n, rng);
  const t = new Tracer({ seed: seed * 31 + n, ...tracerOpts });
  const out = exec(input, t);
  return { t, input, out };
}

/** Timing lab: measured op counts at each size, the per-doubling ratio and its growth class. */
export function timingLab({ exec, make, sizes, kinds, seed = 7, sizeLabel = 'n' }) {
  const rows = sizes.map((n) => {
    const { t } = runOnce(exec, make, n, seed);
    const parts = kinds.map(([k, label]) => ({ k, label, v: t.get(k) })).filter((p) => p.v > 0);
    return { n, parts, total: parts.reduce((s, p) => s + p.v, 0) };
  });
  const ratio = doublingRatio(rows.map((r) => r.total));
  return { rows, ratio, cls: growthClass(ratio), sizeLabel, kinds: kinds.filter(([k]) => rows.some((r) => r.parts.some((p) => p.k === k))) };
}

/** Memory report: peak auxiliary cells and max recursion depth at each size. */
export function memoryLab({ exec, make, sizes, seed = 7, sizeLabel = 'n' }) {
  const rows = sizes.map((n) => {
    const { t } = runOnce(exec, make, n, seed);
    return { n, peak: t.peak, depth: t.maxDepth };
  });
  const fit = spaceFit(sizes, rows.map((r) => r.peak));
  return { rows, fit, space: fit.cls, depth: depthClass(sizes, rows.map((r) => r.depth)), sizeLabel };
}

/** Memoize deterministic evidence per algorithm. */
const cache = new Map();
export function memo(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

/** Bucket a number into the first label whose upper bound it is below. */
export function bucket(x, bands) {
  for (const [max, label] of bands) if (x < max) return label;
  return bands[bands.length - 1][1];
}
