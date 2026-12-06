import GithubIcon from './GithubIcon.jsx';
import { GITHUB_PROFILE, GITHUB_REPO, HANDLE } from '../meta.js';

export default function SiteHeader({ page }) {
  return (
    <header className="sh">
      <a className="sh-logo" href="/">
        <span className="sh-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        games<span className="sh-slash">/</span>
      </a>
      <nav className="sh-nav">
        <a href="/games" className={page === 'games' ? 'on' : ''}>All games</a>
        <a href={GITHUB_PROFILE} target="_blank" rel="noreferrer" className="sh-by">by {HANDLE}</a>
        <a href={GITHUB_REPO} target="_blank" rel="noreferrer" className="sh-gh">
          <GithubIcon /> <span>Star on GitHub</span>
        </a>
      </nav>
    </header>
  );
}
