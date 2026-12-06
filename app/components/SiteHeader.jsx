import { useEffect, useState } from 'react';
import GithubIcon from './GithubIcon.jsx';
import { trackVisit } from '../visits.js';
import { Pixels, GAMEPAD } from './Doodles.jsx';
import { GITHUB_PROFILE, GITHUB_REPO, HANDLE } from '../meta.js';

function VisitCount() {
  const [count, setCount] = useState(null);
  useEffect(() => {
    let live = true;
    trackVisit().then((n) => live && setCount(n));
    return () => { live = false; };
  }, []);
  if (count == null) return null;
  return (
    <span className="sh-visits" title="Total visits to the site">
      <b>{count.toLocaleString()}</b><i> visits</i>
    </span>
  );
}

export default function SiteHeader({ page }) {
  return (
    <header className="sh">
      <a className="sh-logo" href="/">
        <Pixels rows={GAMEPAD} size={3} />
        <span>games<span className="sh-slash">/</span></span>
      </a>
      <nav className="sh-nav">
        <VisitCount />
        <a href="/games" className={page === 'games' ? 'on' : ''}>all games</a>
        <a href={GITHUB_PROFILE} target="_blank" rel="noreferrer" className="sh-by">by {HANDLE}</a>
        <a href={GITHUB_REPO} target="_blank" rel="noreferrer" className="sh-gh sk">
          <GithubIcon /> <span>Star on GitHub</span>
        </a>
      </nav>
    </header>
  );
}
