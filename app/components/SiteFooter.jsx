import GithubIcon from './GithubIcon.jsx';
import { GITHUB_PROFILE, GITHUB_REPO, HANDLE } from '../meta.js';

export default function SiteFooter() {
  return (
    <footer className="sf">
      <div className="sf-left">
        <p className="sf-made">
          Built by <a href={GITHUB_PROFILE} target="_blank" rel="noreferrer">{HANDLE}</a>, between prompts.
        </p>
        <p className="sf-small">Open source · React + Vite · best scores stay in your browser</p>
      </div>
      <div className="sf-links">
        <a href="/games">All games</a>
        <a href={GITHUB_REPO} target="_blank" rel="noreferrer"><GithubIcon size={14} /> Source</a>
        <a href={GITHUB_PROFILE} target="_blank" rel="noreferrer">GitHub profile</a>
      </div>
    </footer>
  );
}
