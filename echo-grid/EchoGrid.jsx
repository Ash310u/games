import { useCallback, useEffect, useState } from 'react';
import { GameShell, Overlay } from '../kit/index.js';
import useEchoGrid from './useEchoGrid.js';
import { KEYMAPS, MAX_LIVES, usesCursor } from './logic.js';
import Board from './Board.jsx';
import PhaseBar from './PhaseBar.jsx';
import './echo-grid.css';

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

export default function EchoGrid({ backHref }) {
  const { state, best, start, press } = useEchoGrid();
  const { phase, round, size, seq, pos, score, lives, lit, litKind, watchStep, grew } = state;
  const cursorMode = usesCursor(size);
  const [cursor, setCursor] = useState(0);

  // Re-centre the cursor whenever the grid changes size.
  useEffect(() => { setCursor(Math.floor((size * size) / 2)); }, [size]);

  const onKey = useCallback((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (phase === 'idle' || phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (cursorMode) {
      if (ARROWS[e.key]) {
        e.preventDefault();
        const [dr, dc] = ARROWS[e.key];
        setCursor((c) => {
          const r = Math.min(size - 1, Math.max(0, Math.floor(c / size) + dr));
          const col = Math.min(size - 1, Math.max(0, (c % size) + dc));
          return r * size + col;
        });
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) press(cursor);
      }
      return;
    }
    const idx = KEYMAPS[size].indexOf(k);
    if (idx >= 0) { e.preventDefault(); if (!e.repeat) press(idx); }
  }, [phase, cursorMode, size, cursor, press, start]);

  const onTile = useCallback((i) => { press(i); }, [press]);

  const playing = phase !== 'idle' && phase !== 'over';
  const stats = [
    { label: 'round', value: playing || phase === 'over' ? round : '–' },
    { label: 'score', value: score, tone: 'accent' },
    { label: 'lives', value: <Hearts n={lives} />, tone: lives <= 1 && playing ? 'bad' : '' },
    { label: 'best', value: best ?? '–' },
  ];

  const hints = cursorMode
    ? [<><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> move</>, <><kbd>Space</kbd> / <kbd>Enter</kbd> select</>, 'or click a tile']
    : [<>press the key shown on each tile</>, size === 3 ? <><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> / <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>Z</kbd><kbd>X</kbd><kbd>C</kbd></> : <><kbd>1</kbd>–<kbd>4</kbd> / <kbd>Q</kbd>–<kbd>R</kbd> / <kbd>A</kbd>–<kbd>F</kbd> / <kbd>Z</kbd>–<kbd>V</kbd></>, 'or click a tile'];

  return (
    <GameShell title="Echo Grid" accent="#5eead4" backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="eg-root">
      <div className="eg-wrap">
        <PhaseBar phase={phase} pos={pos} total={seq.length || 3} watchStep={watchStep} grew={grew} size={size} />
        <Board
          size={size}
          phase={phase}
          lit={lit}
          litKind={litKind}
          cursor={cursor}
          showCursor={cursorMode && phase === 'input'}
          watchStep={watchStep}
          onPress={onTile}
        />
      </div>

      {phase === 'idle' && (
        <Overlay
          eyebrow="sequence memory"
          title="Echo Grid"
          text="Tiles light up in a sequence. Echo it back exactly."
          bullets={[
            'Watch the tiles glow one after another, then repeat the order.',
            'Small grids: press the key printed on each tile (Q W E / A S D / Z X C).',
            'From 5×5 up: arrow keys move a cursor, Space or Enter selects. Clicking works too.',
            `Sequences get longer and the grid grows. A miss costs one of ${MAX_LIVES} lives.`,
          ]}
          onAction={start}
        />
      )}
      {phase === 'over' && (
        <Overlay
          eyebrow={state.newBest ? 'new best!' : 'game over'}
          title={state.newBest ? 'New best score' : 'Out of lives'}
          stats={[
            { label: 'score', value: score, big: true },
            { label: 'round', value: round },
            { label: 'grid', value: `${size}×${size}` },
            { label: 'best', value: best ?? score },
          ]}
          action="Press Enter to play again"
          onAction={start}
        />
      )}
    </GameShell>
  );
}

function Hearts({ n }) {
  return (
    <span className="eg-hearts" aria-label={`${n} lives`} data-lives={n}>
      {Array.from({ length: MAX_LIVES }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}
    </span>
  );
}
