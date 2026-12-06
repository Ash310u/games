import { memo } from 'react';
import { RANKS, SUITS, SUIT_GLYPH, isRedSuit, rankLabel } from './cards.js';

/** 13×4 clickable mini grid of every card. Highlights the pending rank column; dims `used` cards. */
export default memo(function Palette({ pending, used, onPick, disabled }) {
  return (
    <div className={`dm-palette ${disabled ? 'is-off' : ''}`} role="grid" aria-label="card palette">
      {SUITS.map((s) => (
        <div className="dm-pal-row" key={s}>
          {RANKS.map((r) => {
            const id = r + s;
            return (
              <button
                key={id}
                type="button"
                tabIndex={-1}
                data-card={id}
                className={`dm-pal-cell ${isRedSuit(s) ? 'red' : ''} ${pending === r ? 'is-pending' : ''} ${used?.has(id) ? 'is-used' : ''}`}
                onClick={(e) => { e.currentTarget.blur(); if (!disabled) onPick(id); }}
              >
                {rankLabel(r)}<span>{SUIT_GLYPH[s]}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
});

/** Shows the rank typed so far and what to press next. */
export function PendingChip({ pending, idleText = 'type a card: rank then suit' }) {
  return (
    <div className={`dm-pending ${pending ? 'is-on' : ''}`} data-pending={pending ?? ''}>
      {pending ? (
        <>
          <b>{rankLabel(pending)}</b><span className="dm-pending-q">?</span>
          <span className="dm-pending-hint">now <kbd>S</kbd> <kbd>H</kbd> <kbd>D</kbd> <kbd>C</kbd> · <kbd>⌫</kbd> cancel</span>
        </>
      ) : <span className="dm-pending-hint">{idleText}</span>}
    </div>
  );
}
