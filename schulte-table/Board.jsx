import { memo } from 'react';
import { COLS } from './logic.js';

const Cell = memo(function Cell({ idx, item, found, hit, wrong, flashN, center, onPress }) {
  const cls = ['st-cell', found && 'is-found', item.tone && `is-${item.tone}`, center && 'is-center'].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      tabIndex={-1}
      className={cls}
      data-cell={idx}
      data-label={item.label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onPress(idx)}
    >
      <span className="st-num">{item.label}</span>
      {hit && <i key={`h${flashN}`} className="st-ping" />}
      {wrong && <i key={`w${flashN}`} className="st-miss" />}
    </button>
  );
});

/** The labelled square table with a fixation dot in the middle. */
export default memo(function Board({ round, found, hit, wrong, flashN, noHighlight, phase, col, row, onPress }) {
  const { size, cells } = round;
  const odd = size % 2 === 1;
  const mid = odd ? Math.floor((size * size) / 2) : -1;
  const axis = (n, kind) => Array.from({ length: n }, (_, i) => (
    <span key={i} className={(kind === 'col' ? col : row) === i ? 'on' : ''}>{kind === 'col' ? COLS[i] : i + 1}</span>
  ));
  return (
    <div
      className={`st-board is-${phase} ${noHighlight ? 'no-hl' : ''}`}
      style={{ '--st-n': size }}
      data-phase={phase}
      data-size={size}
    >
      <div className="st-axis st-top">{axis(size, 'col')}</div>
      <div className="st-axis st-left">{axis(size, 'row')}</div>
      <div className="st-table" key={`${size}-${round.variant}-${round.order[0]}`}>
        {cells.map((item, i) => (
          <Cell
            key={i}
            idx={i}
            item={item}
            found={found[i] && !noHighlight}
            hit={hit === i}
            wrong={wrong === i}
            flashN={hit === i || wrong === i ? flashN : 0}
            center={i === mid}
            onPress={onPress}
          />
        ))}
        <div className={`st-fix ${odd ? 'is-odd' : ''}`} aria-hidden="true" />
      </div>
      <div className="st-axis st-right">{axis(size, 'row')}</div>
      <div className="st-axis st-bottom">{axis(size, 'col')}</div>
    </div>
  );
});
