import { SIZES, VARIANTS, VARIANT_IDS, maxSizeFor } from './logic.js';

const blurClick = (fn) => (e) => { e.currentTarget.blur(); fn(); };

/** Size / variant / highlight pickers for the start and results cards. */
export default function Settings({ settings, onChange }) {
  const { size, variant, noHighlight } = settings;
  const max = maxSizeFor(variant);
  return (
    <div className="st-settings">
      <div className="st-row">
        <span className="st-row-label">size <kbd>←</kbd><kbd>→</kbd></span>
        <div className="st-seg">
          {SIZES.map((n) => (
            <button key={n} data-size={n} disabled={n > max} className={n === size ? 'on' : ''} onClick={blurClick(() => onChange({ size: n }))}>
              {n}×{n}
            </button>
          ))}
        </div>
      </div>
      <div className="st-row">
        <span className="st-row-label">mode <kbd>↑</kbd><kbd>↓</kbd></span>
        <div className="st-seg">
          {VARIANT_IDS.map((v) => (
            <button key={v} data-variant={v} className={v === variant ? 'on' : ''} onClick={blurClick(() => onChange({ variant: v }))} title={VARIANTS[v].blurb}>
              {VARIANTS[v].label}
            </button>
          ))}
        </div>
      </div>
      <div className="st-row">
        <span className="st-row-label">marks <kbd>H</kbd></span>
        <button className={`st-toggle ${noHighlight ? 'on' : ''}`} data-nohl={noHighlight ? '1' : '0'} onClick={blurClick(() => onChange({ noHighlight: !noHighlight }))}>
          <i />{noHighlight ? 'no highlight (found cells stay unmarked)' : 'found cells are marked'}
        </button>
      </div>
      <p className="st-variant-blurb">{VARIANTS[variant].blurb}</p>
    </div>
  );
}
