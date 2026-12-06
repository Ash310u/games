import { ALGOS } from '../algos/registry.js';
import { KINDS, KIND_LABEL } from '../logic.js';

const Lock = () => (
  <svg className="ad-lock" viewBox="0 0 12 14" aria-hidden="true">
    <path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <rect x="1.5" y="6" width="9" height="7" rx="1.3" fill="currentColor" />
  </svg>
);

/** The manila folder: case number, title, scene, evidence list and the suspect line-up. */
export default function CaseFile({ cs, struck, onOpen, stamp }) {
  return (
    <div className="ad-folder">
      <div className="ad-folder-tab">CASE FILE #{String(cs.file).padStart(2, '0')}</div>
      <div className="ad-folder-body">
        <div className="ad-folder-title">“{cs.def.title}”</div>
        <p className="ad-folder-scene">{cs.def.scene}</p>
        <div className="ad-folder-h">EVIDENCE <span>each costs 1★</span></div>
        <ol className="ad-evlist">
          {KINDS.map((k, i) => {
            const open = !!cs.opened[k];
            return (
              <li key={k} className={open ? 'open' : ''} onClick={() => onOpen(k)}>
                <b>{i + 1}</b>
                <span>{KIND_LABEL[k]}{k === 'interrogation' && cs.experiments.length > 1 ? ` ×${cs.experiments.length}` : ''}</span>
                {open ? <em>filed</em> : <Lock />}
              </li>
            );
          })}
        </ol>
        <div className="ad-folder-h">LINE-UP <span>{cs.def.suspects.filter((s) => !struck[s]).length} standing</span></div>
        <ul className="ad-lineup">
          {cs.def.suspects.map((s) => (
            <li key={s} className={`${struck[s] ? 'out' : ''}${cs.accused.includes(s) ? ' accused' : ''}`}>{ALGOS[s].name}</li>
          ))}
        </ul>
      </div>
      <div className="ad-stamp-conf">CONFIDENTIAL</div>
      {stamp && <div className={`ad-stamp-big ${stamp === 'CASE CLOSED' ? 'ok' : 'bad'}`}>{stamp}</div>}
    </div>
  );
}
