// Registry of every game shown on /games. Each game is lazy-loaded so the
// portfolio home page never downloads game code.
export const GAMES = [
  {
    slug: 'warp-type',
    title: 'Warp Type',
    blurb: 'A pixel space typing test. Every word you type is an obstacle your ship has to dodge. Type fast, fly faster.',
    tags: ['typing', 'pixel art', 'canvas'],
    load: () => import('./warp-type/index.js'),
  },
];

export function findGame(slug) {
  return GAMES.find((g) => g.slug === slug);
}
