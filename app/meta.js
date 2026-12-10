// Site-only details for each game: accent colour and how long a round takes.
export const META = {
  'warp-type': { accent: '#ffec27', round: '1–2 min' },
  'echo-grid': { accent: '#5eead4', round: '~2 min' },
  'ghost-keys': { accent: '#f59e0b', round: '~1 min' },
  'cipher-rush': { accent: '#c084fc', round: '2–3 min' },
  'next-in-line': { accent: '#fb7185', round: '~2 min' },
  'word-chain': { accent: '#34d399', round: '~1 min' },
  constellation: { accent: '#818cf8', round: '~2 min' },
  'key-pop': { accent: '#f43f5e', round: '~1 min' },
  'mirror-type': { accent: '#60a5fa', round: '30–60 s' },
  'color-clash': { accent: '#ef4444', round: '60 s' },
  'key-maze': { accent: '#facc15', round: '2–3 min' },
  'deck-memory': { accent: '#4ade80', round: '~2 min' },
  'speed-read': { accent: '#fb923c', round: '~2 min' },
  'schulte-table': { accent: '#a3e635', round: '~1 min' },
  'weak-keys': { accent: '#f472b6', round: '~1 min' },
  'code-typing': { accent: '#38bdf8', round: '~1 min' },
  'shortcut-dojo': { accent: '#e879f9', round: '~2 min' },
  'listen-type': { accent: '#2dd4bf', round: '~2 min' },
  'n-back': { accent: '#a78bfa', round: '~2 min' },
  'diff-spotter': { accent: '#fbbf24', round: '~1 min' },
  'bug-hunt': { accent: '#f87171', round: '~2 min' },
  'mental-math': { accent: '#f97316', round: '~1 min' },
  'number-recall': { accent: '#67e8f9', round: '~1 min' },
  'algorithm-detective': { accent: '#e11d48', round: '~3 min' },
  'gut-check': { accent: '#ffd23f', round: '~2 min' },
  'odds-of-wanting': { accent: '#e5383b', round: '~5 sec' },
};

export const GITHUB_PROFILE = 'https://github.com/ash310u';
export const GITHUB_REPO = 'https://github.com/Ash310u/games';
export const HANDLE = '@ash310u';

export const meta = (slug) => META[slug] ?? { accent: '#7c8cff', round: '~1 min' };
