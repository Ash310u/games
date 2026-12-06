import { PACKS } from './packs.js';
import { masteryPct } from './mastery.js';

const fmtTime = (t) => (t == null ? '–' : `${t.toFixed(1)}s`);

/** Pack list with mastery bars. Keys 1–3 choose (handled by the hook); click works too. */
export default function PackPicker({ packIdx, boxes, bests, onSelect }) {
  return (
    <div className="sd-packs" role="radiogroup" aria-label="pack">
      {PACKS.map((p, i) => {
        const pct = masteryPct(boxes, p);
        const b = bests[p.id];
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={i === packIdx}
            className={`sd-pack${i === packIdx ? ' on' : ''}`}
            data-pack={p.id}
            onClick={(e) => { e.currentTarget.blur(); onSelect(i); }}
          >
            <kbd>{i + 1}</kbd>
            <span className="sd-pack-name"><b>{p.name}</b><small>{p.sub} · {p.items.length}</small></span>
            <span className="sd-pack-bar" aria-label={`${pct}% mastered`}><i style={{ width: `${pct}%` }} /></span>
            <span className="sd-pack-pct">{pct}%</span>
            <span className="sd-pack-best">{b.acc[0] == null ? 'not played' : `${b.acc[0]}% · ${fmtTime(b.time[0])}`}</span>
          </button>
        );
      })}
    </div>
  );
}
