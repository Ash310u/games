// Past rolls, kept in this browser so the strip of recent answers survives a reload.
const KEY = 'games_odds_rolls';
const KEEP = 5;

export function loadRolls() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return { count: data.count || 0, last: Array.isArray(data.last) ? data.last : [] };
  } catch { return { count: 0, last: [] }; }
}

/** Adds one roll's yes percentage and returns the updated record. */
export function saveRoll(yes) {
  const data = loadRolls();
  const next = { count: data.count + 1, last: [yes, ...data.last].slice(0, KEEP) };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  return next;
}
