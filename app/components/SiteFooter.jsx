import GithubIcon from './GithubIcon.jsx';
import { Pixels, HEART } from './Doodles.jsx';
import { GITHUB_PROFILE, GITHUB_REPO, HANDLE } from '../meta.js';

export default function SiteFooter() {
  return (
    <footer className="sf">
      <div className="sf-left">
        <p className="sf-made">
          drawn &amp; coded by <a href={GITHUB_PROFILE} target="_blank" rel="noreferrer">{HANDLE}</a>, between prompts
          <Pixels rows={HEART} size={3} className="sf-heart" />
        </p>
        <p className="sf-small">open source · react + vite · best scores stay in your browser</p>
      </div>
      <div className="sf-links">
        <a href="/games">all games</a>
        <a href={GITHUB_REPO} target="_blank" rel="noreferrer"><GithubIcon size={14} /> source</a>
        <a href={GITHUB_PROFILE} target="_blank" rel="noreferrer">github.com/ash310u</a>
      </div>
    </footer>
  );
}
