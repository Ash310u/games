// Accent colour per game (matches each game's GameShell accent).
const ACCENTS = {
  'warp-type': '#ffec27',
  'echo-grid': '#5eead4',
  'ghost-keys': '#f59e0b',
  'cipher-rush': '#c084fc',
  'next-in-line': '#fb7185',
  'word-chain': '#34d399',
  constellation: '#818cf8',
  'key-pop': '#f43f5e',
  'mirror-type': '#60a5fa',
  'color-clash': '#ef4444',
  'key-maze': '#facc15',
};

export default function Hub({ games }) {
  return (
    <div className="hub">
      <header className="hub-head">
        <h1>games</h1>
        <p>Small keyboard games about typing, memory and patterns. Pick one and press Enter.</p>
      </header>
      <ul className="hub-grid">
        {games.map((g, i) => (
          <li key={g.slug}>
            <a className="hub-card" href={`#/${g.slug}`} style={{ '--accent': ACCENTS[g.slug] ?? '#7c8cff' }}>
              <span className="hub-num">{String(i + 1).padStart(2, '0')}</span>
              <h2>{g.title}</h2>
              <p>{g.blurb}</p>
              <div className="hub-tags">
                {g.tags.map((t) => <span key={t}>{t}</span>)}
              </div>
              <span className="hub-play">Play →</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
