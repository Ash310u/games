// The seven colours. No name is a prefix of another, so a typed answer can
// auto-submit the moment it matches a full name.
export const COLORS = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#facc15',
  purple: '#a855f7',
  orange: '#fb8a2e',
  pink: '#f472b6',
};
export const NAMES = Object.keys(COLORS);

// Hue neighbours: never put one of these behind the other as a background tile.
const NEAR = {
  red: ['orange', 'pink'], orange: ['red', 'yellow'], yellow: ['orange', 'green'],
  green: ['yellow'], blue: ['purple'], purple: ['blue', 'pink'], pink: ['red', 'purple'],
};

export const isName = (v) => Object.prototype.hasOwnProperty.call(COLORS, v);
export const tileOk = (tile, ink) => tile !== ink && !NEAR[ink].includes(tile);

if (import.meta.env?.DEV) {
  for (const a of NAMES) for (const b of NAMES) {
    if (a !== b && b.startsWith(a)) console.warn(`color-clash: "${a}" is a prefix of "${b}"`);
  }
}
