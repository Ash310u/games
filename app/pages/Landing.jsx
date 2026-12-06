import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import AgentTerminal from '../components/AgentTerminal.jsx';
import GameCard from '../components/GameCard.jsx';
import { Arrow, Squiggle, Star, Spark, Pixels, ROCKET, COFFEE } from '../components/Doodles.jsx';

const NOTES = [
  ['Keyboard only', 'Every game plays without touching the mouse. Hands stay on home row.'],
  ['One-minute rounds', 'Short enough to fit between prompts, long enough to reset your head.'],
  ['No sign-up', 'Nothing to install or log into. Best scores live in your browser.'],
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
          <p className="hero-eyebrow"><Pixels rows={ROCKET} size={3} /> games for developers</p>
          <h1>
            Your agents are busy.
            <span className="hl">Play something.</span>
          </h1>
          <Squiggle className="hero-squiggle" />
          <p className="hero-sub">
            The swarm is running, CI is spinning, the diff isn't ready yet. These are small keyboard
            games for that gap: typing, memory and pattern puzzles you can finish before the next
            prompt comes back.
          </p>
          <div className="hero-cta">
            <button className="btn btn-primary" onClick={random}>▶ play a random game</button>
            <a className="btn" href="#games">browse all {games.length} ↓</a>
          </div>
          <Star className="doodle hero-star" />
        </div>
        <div className="hero-term">
          <span className="note-hand hero-label">your agents, very busy</span>
          <Arrow className="doodle hero-arrow" />
          <AgentTerminal />
          <Pixels rows={COFFEE} size={4} className="hero-coffee" title="coffee" />
        </div>
      </section>

      <section className="notes">
        {NOTES.map(([t, d], i) => (
          <div key={t} className={`note note-${i}`}><h3>{t}</h3><p>{d}</p></div>
        ))}
      </section>

      <section className="games-sec" id="games">
        <div className="sec-head">
          <h2>All games <Spark className="doodle sec-spark" /></h2>
          <a href="/games">open the games page →</a>
        </div>
        <div className="grid">
          {games.map((g, i) => <GameCard key={g.slug} game={g} index={i} />)}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
