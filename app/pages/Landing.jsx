import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import AgentTerminal from '../components/AgentTerminal.jsx';
import GameCard from '../components/GameCard.jsx';

const WHY = [
  ['Keyboard only', 'Every game plays without touching the mouse. Your hands never leave home row.'],
  ['One-minute rounds', 'Short enough to fit between prompts, long enough to reset your head.'],
  ['No sign-up', 'Nothing to install or log into. Best scores stay in your browser.'],
  ['Extension-safe', 'Typing goes through a focused input, so Vimium and friends stay quiet.'],
];

export default function Landing({ games }) {
  const random = () => {
    const g = games[Math.floor(Math.random() * games.length)];
    window.location.assign(`/games/${g.slug}`);
  };
  return (
    <div className="site">
      <SiteHeader />
      <section className="hero">
        <div className="hero-copy">
          <p className="hero-eyebrow">games for developers</p>
          <h1>Your agents are busy.<br /><span>Play something.</span></h1>
          <p className="hero-sub">
            The swarm is running, CI is spinning, the diff isn't ready yet. These are small keyboard
            games for that gap: typing, memory and pattern puzzles you can finish before the next
            prompt comes back.
          </p>
          <p className="hero-note">Not an ADHD game. A your-agents-are-still-running game.</p>
          <div className="hero-cta">
            <button className="btn btn-primary" onClick={random}>Play a random game</button>
            <a className="btn" href="#games">Browse all {games.length} games ↓</a>
          </div>
        </div>
        <AgentTerminal />
      </section>

      <section className="why">
        {WHY.map(([t, d]) => (
          <div key={t}><h3>{t}</h3><p>{d}</p></div>
        ))}
      </section>

      <section className="games-sec" id="games">
        <div className="sec-head">
          <h2>All games</h2>
          <a href="/games">Open the games page →</a>
        </div>
        <div className="grid">
          {games.map((g, i) => <GameCard key={g.slug} game={g} index={i} />)}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
