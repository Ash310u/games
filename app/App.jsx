import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { GAMES, findGame } from '../index.js';
import Hub from './Hub.jsx';

// Hash routes ("#/echo-grid") work on any static host without server config.
const slugFromHash = () => window.location.hash.replace(/^#\/?/, '').split(/[/?#]/)[0];

export default function App() {
  const [slug, setSlug] = useState(slugFromHash);

  useEffect(() => {
    const onHash = () => { setSlug(slugFromHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const game = slug ? findGame(slug) : null;
  const Game = useMemo(() => (game ? lazy(game.load) : null), [game]);

  useEffect(() => {
    document.title = game ? `${game.title} · games` : 'games';
  }, [game]);

  if (slug && !game) {
    return (
      <div className="hub-empty">
        <p>No game called “{slug}”.</p>
        <a href="#/">All games</a>
      </div>
    );
  }

  if (Game) {
    return (
      <Suspense fallback={<div className="hub-empty">loading…</div>}>
        <Game key={slug} backHref="#/" />
      </Suspense>
    );
  }

  return <Hub games={GAMES} />;
}
