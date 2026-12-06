import { cardLabel } from './cards.js';

// Pairs of cards the player mixes up, counted in localStorage (unordered pairs).
const KEY = 'deck_memory_confusions';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function addConfusion(a, b) {
  if (!a || !b || a === b) return;
  const key = [a, b].sort().join('|');
  const all = load();
  all[key] = (all[key] || 0) + 1;
  localStorage.setItem(KEY, JSON.stringify(all));
}

/** Most frequent mix-ups: [{ a, b, n, label }]. */
export function topConfusions(n = 4) {
  return Object.entries(load())
    .sort((x, y) => y[1] - x[1])
    .slice(0, n)
    .map(([k, count]) => {
      const [a, b] = k.split('|');
      return { a, b, n: count, label: `${cardLabel(a)} ↔ ${cardLabel(b)}` };
    });
}
