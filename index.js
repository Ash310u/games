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
  {
    slug: 'echo-grid',
    title: 'Echo Grid',
    blurb: 'Lights flash in a sequence, then go dark. Repeat it from memory with clicks or keys while the grid grows from 3×3 to 9×9.',
    tags: ['memory', 'sequence'],
    load: () => import('./echo-grid/index.js'),
  },
  {
    slug: 'ghost-keys',
    title: 'Ghost Keys',
    blurb: 'A word flashes for a split second and vanishes. Type it from memory. Words get longer, flashes get shorter.',
    tags: ['typing', 'memory'],
    load: () => import('./ghost-keys/index.js'),
  },
  {
    slug: 'cipher-rush',
    title: 'Cipher Rush',
    blurb: 'Every word is scrambled with a secret letter key. Crack the pattern and type the real word before time runs out.',
    tags: ['typing', 'pattern'],
    load: () => import('./cipher-rush/index.js'),
  },
  {
    slug: 'next-in-line',
    title: 'Next in Line',
    blurb: 'Numbers and letters follow a hidden rule. Spot it and type what comes next before the timer ends.',
    tags: ['pattern', 'logic'],
    load: () => import('./next-in-line/index.js'),
  },
  {
    slug: 'word-chain',
    title: 'Word Chain',
    blurb: 'Every word must start with the last letter of the one before. No repeats, a shrinking timer, longer words score more.',
    tags: ['typing', 'vocabulary'],
    load: () => import('./word-chain/index.js'),
  },
  {
    slug: 'constellation',
    title: 'Constellation',
    blurb: 'Numbered stars flash for a moment, then the numbers disappear. Connect them in order from memory.',
    tags: ['memory', 'spatial'],
    load: () => import('./constellation/index.js'),
  },
  {
    slug: 'key-pop',
    title: 'Key Pop',
    blurb: 'Letters pop up all over the screen with a closing ring. Hit each key before its ring closes.',
    tags: ['reflex', 'keyboard'],
    load: () => import('./key-pop/index.js'),
  },
  {
    slug: 'mirror-type',
    title: 'Mirror Type',
    blurb: 'A typing test where the text is mirrored, flipped or upside down. Type it the right way round.',
    tags: ['typing', 'perception'],
    load: () => import('./mirror-type/index.js'),
  },
  {
    slug: 'color-clash',
    title: 'Color Clash',
    blurb: 'A colour word printed in the wrong ink. Type the ink colour, not the word, as fast as you can.',
    tags: ['focus', 'typing'],
    load: () => import('./color-clash/index.js'),
  },
  {
    slug: 'key-maze',
    title: 'Key Maze',
    blurb: 'Every tile has a letter. Type a neighbour\'s letter to step onto it and find your way to the star.',
    tags: ['pathfinding', 'keyboard'],
    load: () => import('./key-maze/index.js'),
  },
  {
    slug: 'schulte-table',
    title: 'Schulte Table',
    blurb: 'Find 1 to 25 in order while your eyes stay on the centre. Trains the wide vision that fast reading needs.',
    tags: ['reading', 'focus'],
    load: () => import('./schulte-table/index.js'),
  },
  {
    slug: 'weak-keys',
    title: 'Weak Keys',
    blurb: 'Tracks the keys you fumble and writes practice text aimed right at them, with a heatmap of your keyboard.',
    tags: ['typing', 'practice'],
    load: () => import('./weak-keys/index.js'),
  },
  {
    slug: 'shortcut-dojo',
    title: 'Shortcut Dojo',
    blurb: 'It names an action, you press the shortcut. Packs for Vim, VS Code and the terminal.',
    tags: ['keyboard', 'shortcuts'],
    load: () => import('./shortcut-dojo/index.js'),
  },
  {
    slug: 'listen-type',
    title: 'Listen & Type',
    blurb: 'The browser reads a sentence aloud and you type what you hear. Ears and fingers, together.',
    tags: ['typing', 'listening'],
    load: () => import('./listen-type/index.js'),
  },
  {
    slug: 'n-back',
    title: 'N-Back',
    blurb: 'Squares light up one by one. Press when the current one matches the one N steps back. Adapts to you.',
    tags: ['memory', 'focus'],
    load: () => import('./n-back/index.js'),
  },
  {
    slug: 'bug-hunt',
    title: 'Bug Hunt',
    blurb: 'A short snippet with one bug hiding in it. Point to the broken line and learn why it breaks.',
    tags: ['code', 'logic'],
    load: () => import('./bug-hunt/index.js'),
  },
  {
    slug: 'mental-math',
    title: 'Mental Math Sprint',
    blurb: 'Times tables, percentages, powers of two. No lives, just your personal-best curve and the facts that slow you down.',
    tags: ['math', 'practice'],
    load: () => import('./mental-math/index.js'),
  },
];

export function findGame(slug) {
  return GAMES.find((g) => g.slug === slug);
}
