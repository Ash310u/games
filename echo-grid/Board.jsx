import { memo } from 'react';
import { KEYMAPS } from './logic.js';

const Tile = memo(function Tile({ index, label, lit, litKind, cursor, delay, onPress }) {
  const cls = ['eg-tile', lit && `is-lit is-${litKind}`, cursor && 'is-cursor'].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      tabIndex={-1}
      className={cls}
      style={{ animationDelay: `${delay}ms` }}
      data-tile={index}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onPress(index)}
    >
      {label && <span className="eg-key">{label}</span>}
    </button>
  );
});

/** Square board. Keyed by size so tiles pop in fresh whenever the grid grows. */
export default function Board({ size, phase, lit, litKind, cursor, showCursor, watchStep, onPress }) {
  const keys = KEYMAPS[size];
  const tiles = [];
  for (let i = 0; i < size * size; i++) {
    const r = Math.floor(i / size), c = i % size;
    tiles.push(
      <Tile
        key={i}
        index={i}
        label={keys?.[i]}
        lit={lit === i}
        litKind={litKind}
        cursor={showCursor && cursor === i}
        delay={(r + c) * 35}
        onPress={onPress}
      />,
    );
  }
  return (
    <div
      className={`eg-board is-${phase}`}
      data-phase={phase}
      data-size={size}
      data-lit={lit ?? ''}
      data-lit-kind={litKind ?? ''}
      data-step={watchStep}
    >
      <div key={size} className="eg-grid" style={{ '--eg-n': size }}>{tiles}</div>
    </div>
  );
}
