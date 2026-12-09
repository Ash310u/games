// Seeded random numbers, so a day's puzzle is the same for everyone.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Helpers on top of a random source r(): range, whole number, pick, chance. */
export function dice(r) {
  const range = (lo, hi) => lo + r() * (hi - lo);
  const int = (lo, hi) => Math.floor(range(lo, hi + 1));
  return { r, range, int, pick: (list) => list[int(0, list.length - 1)], chance: (p) => r() < p };
}
