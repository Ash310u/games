import { useEffect, useRef, useState } from 'react';
import { PREVIEWS } from '../previews.js';
import { meta } from '../meta.js';

/** Previews only animate while the card is on screen. */
function useOnScreen() {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, on];
}

export default function GameCard({ game, index }) {
  const Preview = PREVIEWS[game.slug];
  const { accent, round } = meta(game.slug);
  const [ref, onScreen] = useOnScreen();
  return (
    <a ref={ref} className="gc" href={`/games/${game.slug}`} style={{ '--accent': accent }} data-game={game.slug}>
      <span className="gc-tape" aria-hidden="true" />
      <div className="gc-preview" data-preview={game.slug} aria-hidden="true">
        {Preview && <Preview active={onScreen} />}
        <span className="gc-num">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <div className="gc-body">
        <div className="gc-title">
          <h3>{game.title}</h3>
          <span className="gc-round">{round}</span>
        </div>
        <p>{game.blurb}</p>
        <div className="gc-foot">
          <div className="gc-tags">{game.tags.map((t) => <span key={t}>{t}</span>)}</div>
          <span className="gc-play">PLAY ▶</span>
        </div>
      </div>
    </a>
  );
}
