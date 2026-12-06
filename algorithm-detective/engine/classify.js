/**
 * Turns measured numbers into the verdicts the evidence notes print.
 * Shared by the game and by verify-cases.mjs, so a claim in the game is
 * exactly what the verifier checks.
 */

export const GROWTH = {
  log: { label: 'logarithmic', short: 'log n', ratio: '≈ ×1' },
  sqrt: { label: 'square-root', short: '√n', ratio: '≈ ×1.4' },
  n: { label: 'linear', short: 'n', ratio: '≈ ×2' },
  nlogn: { label: 'n log n', short: 'n log n', ratio: '≈ ×2.2' },
  n2: { label: 'quadratic', short: 'n²', ratio: '≈ ×4' },
  exp: { label: 'exponential', short: '2ⁿ', ratio: '≫ ×4' },
};

/** Per-doubling growth ratio from counts at n, 2n, 4n (geometric mean of the two doublings). */
export function doublingRatio(counts) {
  const a = Math.max(1, counts[0]), c = Math.max(1, counts[counts.length - 1]);
  return Math.pow(c / a, 1 / (counts.length - 1));
}

export function growthClass(r) {
  if (r < 1.25) return 'log';
  if (r < 1.7) return 'sqrt';
  if (r < 2.07) return 'n';
  if (r < 2.8) return 'nlogn';
  if (r < 6) return 'n2';
  return 'exp';
}

export const SPACE = {
  '1': 'constant extra space (worked in place)',
  n: 'extra space that grows with n',
  n2: 'a table that grows with n²',
};

/**
 * Fit aux(n) ≈ slope·n + base through the two extreme sizes and classify.
 * sizes/peaks are parallel arrays.
 */
export function spaceFit(sizes, peaks) {
  const n0 = sizes[0], n1 = sizes[sizes.length - 1];
  const p0 = peaks[0], p1 = peaks[peaks.length - 1];
  const slope = (p1 - p0) / (n1 - n0);
  const base = p0 - slope * n0;
  const ratio = p1 / Math.max(1, p0);
  let cls;
  if (p1 - p0 <= 64 && ratio < 1.5) cls = '1';
  else if (ratio > (n1 / n0) * 2) cls = 'n2';
  else cls = 'n';
  return { slope, base, cls };
}

export const DEPTH = {
  none: 'no recursion',
  log: 'recursion about log n deep',
  n: 'recursion about n deep',
  exp: 'recursion as deep as the input',
};

export function depthClass(sizes, depths) {
  const d0 = depths[0], d1 = depths[depths.length - 1];
  const n0 = sizes[0], n1 = sizes[sizes.length - 1];
  if (d1 <= 1) return 'none';
  if (d1 / Math.max(1, d0) > (n1 / n0) * 0.6) return 'n';
  return 'log';
}

export const fmt = (x) => (typeof x === 'number' ? Math.round(x).toLocaleString('en-US') : String(x));
export const fmtRatio = (r) => `×${r >= 100 ? Math.round(r) : r.toFixed(2)}`;
