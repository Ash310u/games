// Site-wide visit counter backed by Abacus (https://abacus.jasoncameron.dev),
// a free, no-signup counting API. A "visit" is one browser session: opening
// the site (any page, games included) counts once, and moving between pages in
// the same tab does not. Coming back later in a new tab or session counts again.
const API = 'https://abacus.jasoncameron.dev';
const KEY = 'ash310u-games/visits';
const SESSION_FLAG = 'games:visit-counted';

let pending = null;

function counted() {
  try { return sessionStorage.getItem(SESSION_FLAG) === '1'; } catch { return false; }
}

function markCounted() {
  try { sessionStorage.setItem(SESSION_FLAG, '1'); } catch { /* private mode: count again next page */ }
}

// Resolves to the total visit count, or null if the API can't be reached.
export function trackVisit() {
  if (pending) return pending;
  // Local dev only reads the count so testing doesn't inflate it.
  const hit = !import.meta.env.DEV && !counted();
  pending = fetch(`${API}/${hit ? 'hit' : 'get'}/${KEY}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (typeof data?.value !== 'number') return null;
      if (hit) markCounted();
      return data.value;
    })
    .catch(() => null);
  return pending;
}
