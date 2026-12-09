// Puzzle numbers: #1 is the launch day, one new puzzle per local calendar day.
const LAUNCH = [2026, 11, 10]; // 10 Dec 2026 (months count from 0)
const DAY = 86400000;
const stamp = (y, m, d) => Date.UTC(y, m, d);

export function todayNo(now = new Date()) {
  return Math.max(1, Math.round((stamp(now.getFullYear(), now.getMonth(), now.getDate()) - stamp(...LAUNCH)) / DAY) + 1);
}

/** The calendar date a puzzle number belongs to. */
export function dateOf(no) {
  return new Date(LAUNCH[0], LAUNCH[1], LAUNCH[2] + no - 1);
}

export function dayLabel(no, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
  return dateOf(no).toLocaleDateString(undefined, opts);
}
