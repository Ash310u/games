import { memo, useMemo } from 'react';
import { E, S, neighbours } from './maze.js';

/** Fits the grid to the stage: big tiles on small mazes, smaller ones later. */
export function cellSize(maze) {
  return Math.floor(Math.min(68, 1040 / maze.cols, 500 / maze.rows));
}

/** Floor bridges between linked tiles plus wall lines, drawn once per maze. */
const MazeLines = memo(function MazeLines({ maze, cell }) {
  const { cols, rows, open } = maze;
  const { bridges, walls } = useMemo(() => {
    const b = [], w = [];
    const half = cell * 0.26;
    open.forEach((o, i) => {
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell;
      const cx = x + cell / 2, cy = y + cell / 2;
      if (o & E) b.push(<rect key={`e${i}`} x={cx} y={cy - half} width={cell} height={half * 2} rx={4} />);
      else if (i % cols < cols - 1) w.push(`M${x + cell} ${y}V${y + cell}`);
      if (o & S) b.push(<rect key={`s${i}`} x={cx - half} y={cy} width={half * 2} height={cell} rx={4} />);
      else if (i < cols * (rows - 1)) w.push(`M${x} ${y + cell}H${x + cell}`);
    });
    return { bridges: b, walls: w.join('') };
  }, [maze, cell, cols, rows, open]);

  return (
    <svg className="km-lines" width={cols * cell} height={rows * cell} aria-hidden="true">
      <g className="km-bridges">{bridges}</g>
      <path className="km-walls" d={walls} />
      <rect className="km-outer" x={0} y={0} width={cols * cell} height={rows * cell} rx={10} />
    </svg>
  );
});

/** The maze: tiles with letters, trail, goal star and the sliding player token. */
function Board({ level, letters, pos, moves, warn, shuffleId, boardRef }) {
  const { maze } = level;
  const cell = cellSize(maze);
  const nb = new Set(neighbours(maze, pos));
  const px = (pos % maze.cols) * cell, py = ((pos / maze.cols) | 0) * cell;

  return (
    <div
      ref={boardRef}
      className={`km-board ${warn ? 'is-warn' : ''}`}
      style={{ '--km-cell': `${cell}px`, width: maze.cols * cell, height: maze.rows * cell, gridTemplateColumns: `repeat(${maze.cols}, ${cell}px)` }}
      data-cols={maze.cols}
      data-rows={maze.rows}
      data-open={maze.open.join(',')}
      data-pos={pos}
      data-goal={maze.goal}
      data-moves={moves}
      data-shortest={level.shortest}
      data-shuffle={shuffleId}
    >
      <MazeLines maze={maze} cell={cell} />
      {letters.map((l, i) => {
        const cls = ['km-tile'];
        if (nb.has(i)) cls.push('is-nb');
        if (level.trail[i]) cls.push('is-trail');
        if (i === pos) cls.push('is-here');
        if (i === maze.goal) cls.push('is-goal');
        return (
          <div key={i} className={cls.join(' ')} data-cell={i} data-letter={l}>
            <span key={shuffleId} className="km-letter">{l}</span>
            {i === maze.goal && <span className="km-star">★</span>}
          </div>
        );
      })}
      <div className="km-token" style={{ transform: `translate(${px}px, ${py}px)` }}>
        <span />
      </div>
    </div>
  );
}

export default memo(Board);
