import { memo } from 'react';

/**
 * 3×3 grid. `cell` is the current trial's square; it glows while `showing`
 * and keeps an outline for position feedback (hit / fa / miss) until the next trial.
 */
function Board({ cell, letter, showing, fb, phase, trial }) {
  const cells = [];
  for (let i = 0; i < 9; i++) {
    const here = i === cell;
    const cls = ['nb-cell', here && showing && 'is-lit', here && fb && `is-${fb}`].filter(Boolean).join(' ');
    cells.push(
      <div key={i} className={cls} data-cell={i}>
        {here && showing && letter && <span className="nb-letter" key={trial}>{letter}</span>}
      </div>,
    );
  }
  return (
    <div className={`nb-board is-${phase}`} data-lit={showing ? cell : ''} data-letter={showing ? letter ?? '' : ''} data-trial={trial}>
      {cells}
    </div>
  );
}

export default memo(Board);
