import { memo } from 'react';

/**
 * A row of big mono boxes, one per item, grouped in threes (chunking).
 * items: array of chars ('' = empty); marks: optional per-box 'ok' | 'bad' | 'missing'.
 * caret: index of the next box to fill (input phase).
 */
function Boxes({ items, marks, caret = -1, tone = '', stagger = false, label }) {
  const n = items.length;
  const groups = [];
  for (let i = 0; i < n; i += 3) groups.push(i);
  return (
    <div className={`nr-row ${tone ? `is-${tone}` : ''}`} style={{ '--nr-n': n, '--nr-g': groups.length }} data-row={label}>
      {groups.map((g) => (
        <div className="nr-group" key={g}>
          {items.slice(g, g + 3).map((c, j) => {
            const i = g + j;
            const cls = ['nr-box', c && 'is-filled', marks?.[i] && `is-${marks[i]}`, i === caret && 'is-caret'].filter(Boolean).join(' ');
            return (
              <span key={i} className={cls} style={stagger ? { animationDelay: `${i * 28}ms` } : undefined} data-i={i}>
                {c ? <b key={c}>{c}</b> : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default memo(Boxes);
