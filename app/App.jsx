import { Suspense, lazy, useEffect, useMemo } from 'react';
import { GAMES, findGame } from '../index.js';
import Landing from './pages/Landing.jsx';
import GamesPage from './pages/GamesPage.jsx';
import NotFound from './pages/NotFound.jsx';

// Routes: "/" landing, "/games" all games, "/games/<slug>" one game.
function route() {
  // keep old "#/<slug>" links working
  const hash = window.location.hash.match(/^#\/([\w-]+)/);
  if (hash && findGame(hash[1])) {
    window.location.replace(`/games/${hash[1]}`);
    return { page: 'redirect' };
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { page: 'landing' };
  if (path === '/games') return { page: 'games' };
  const m = path.match(/^\/games\/([\w-]+)$/);
  if (m) return findGame(m[1]) ? { page: 'game', slug: m[1] } : { page: '404', what: m[1] };
  return { page: '404', what: path.slice(1) };
}

export default function App() {
  const r = useMemo(route, []);
  const game = r.slug ? findGame(r.slug) : null;
  const Game = useMemo(() => (game ? lazy(game.load) : null), [game]);

  useEffect(() => {
    document.title = game ? `${game.title} · games for developers` : r.page === 'games' ? 'All games · games for developers' : 'games for developers';
    document.body.classList.toggle('in-game', !!game);
  }, [game, r.page]);

  if (r.page === 'redirect') return null;
  if (r.page === 'landing') return <Landing games={GAMES} />;
  if (r.page === 'games') return <GamesPage games={GAMES} />;
  if (Game) {
    return (
      <Suspense fallback={<div className="nf">loading…</div>}>
        <Game backHref="/games" />
      </Suspense>
    );
  }
  return <NotFound what={r.what} />;
}
