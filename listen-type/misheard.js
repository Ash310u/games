// All-time tally of words the player got wrong, kept in localStorage.
const KEY = 'listen-type_misheard';

export function loadMisheard() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function addMisheard(words) {
  if (!words.length) return;
  const all = loadMisheard();
  for (const w of words) all[w] = (all[w] || 0) + 1;
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function topMisheard(n = 5) {
  return Object.entries(loadMisheard()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
}
