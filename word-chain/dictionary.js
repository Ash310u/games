// Lazily loads the ~275k word list. The dynamic import keeps the 3MB JSON in
// its own chunk, fetched only when the game mounts. Cached across remounts.
let pending = null;

export function loadDictionary() {
  if (!pending) {
    pending = import('an-array-of-english-words')
      .then((m) => new Set(m.default))
      .catch((err) => { pending = null; throw err; });
  }
  return pending;
}

/** Common words used to start a run; all end in friendly letters. */
export const SEEDS = [
  'planet', 'garden', 'river', 'stone', 'forest', 'candle', 'window', 'rocket',
  'silver', 'market', 'travel', 'bridge', 'castle', 'dragon', 'island', 'mirror',
  'pencil', 'rabbit', 'shadow', 'summer', 'thunder', 'velvet', 'winter', 'anchor',
  'butter', 'copper', 'desert', 'engine', 'flower', 'guitar', 'harbor', 'jacket',
  'kitten', 'lemon', 'meadow', 'number', 'orange', 'pepper', 'puzzle', 'sunset',
  'tiger', 'violet', 'wonder', 'basket', 'cotton', 'dinner', 'helmet', 'marble',
];
