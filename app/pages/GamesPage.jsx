import { useMemo, useState } from 'react';
import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import GameCard from '../components/GameCard.jsx';
import { Squiggle } from '../components/Doodles.jsx';

export default function GamesPage({ games }) {
  const tags = useMemo(() => [...new Set(games.flatMap((g) => g.tags))], [games]);
  const [tag, setTag] = useState(null);
  const shown = tag ? games.filter((g) => g.tags.includes(tag)) : games;
  return (
    <div className="site">
      <SiteHeader page="games" />
      <section className="gp-head">
        <h1>All games</h1>
        <Squiggle className="gp-squiggle" />
        <p>{games.length} keyboard games for the minutes your agents are busy. Pick one and press Enter.</p>
        <div className="gp-tags">
          <button className={!tag ? 'on' : ''} onClick={() => setTag(null)}>all</button>
          {tags.map((t) => (
            <button key={t} className={tag === t ? 'on' : ''} onClick={() => setTag(tag === t ? null : t)}>{t}</button>
          ))}
        </div>
      </section>
      <section className="games-sec">
        <div className="grid">
          {shown.map((g) => <GameCard key={g.slug} game={g} index={games.indexOf(g)} />)}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
