import { useRef, useState } from 'react';
import { sfx } from '../../kit/index.js';
import { W, H, LINE } from '../puzzle.js';
import { scoreSplit } from '../score.js';
import { useKey, isGo } from '../keys.js';
import { useDrag, clamp } from '../pointer.js';

/** Mark an exact fraction of the way along a bare line. */
export default function Split({ spec, onResult, done }) {
  const [x, setX] = useState(null);
  const cur = useRef(null);
  const set = (v) => { cur.current = clamp(v, LINE.x0, LINE.x1); setX(cur.current); };

  const lock = () => {
    if (done || cur.current === null) return;
    sfx.pop();
    onResult(scoreSplit(spec, cur.current, LINE.x1 - LINE.x0));
  };

  const drag = useDrag({ enabled: !done, onMove: (p) => set(p.x), onRelease: (p) => { set(p.x); lock(); } });

  useKey((e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      set((cur.current ?? (LINE.x0 + LINE.x1) / 2) + (e.shiftKey ? 1 : 7) * (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (isGo(e)) { e.preventDefault(); lock(); }
  }, !done);

  const y = LINE.y, fromX = spec.from === 'left' ? LINE.x0 : LINE.x1;
  return (
    <>
      <div className="gch-stage">
        <svg viewBox={`0 0 ${W} ${H}`} className={done ? '' : 'gch-touch'} {...drag}>
          <text className="gch-big gch-target" x={W / 2} y="92" textAnchor="middle">{spec.num}/{spec.den}</text>
          <path className="gch-ink gch-thick" d={`M${LINE.x0} ${y} q130 -5 260 0 t260 0`} />
          <path className="gch-ink gch-thick" d={`M${LINE.x0} ${y - 22} V${y + 22} M${LINE.x1} ${y - 22} V${y + 22}`} />
          <text className="gch-note" x={LINE.x0} y={y + 52} textAnchor="middle">left</text>
          <text className="gch-note" x={LINE.x1} y={y + 52} textAnchor="middle">right</text>
          <path className="gch-arrow" d={`M${fromX} ${y + 92} V${y + 64} m-8 10 l8 -10 l8 10`} />
          <text className="gch-note" x={fromX} y={y + 116} textAnchor={spec.from === 'left' ? 'start' : 'end'} dx={spec.from === 'left' ? -16 : 16}>measure from here</text>
          {done && <path className="gch-truth-line gch-solid" d={`M${spec.x} ${y - 34} V${y + 34}`} />}
          {x !== null && (
            <g>
              <path className="gch-cut" d={`M${x} ${y - 30} V${y + 30}`} />
              <path className="gch-handle" d={`M${x - 12} ${y - 48} h24 l-12 16 z`} />
            </g>
          )}
        </svg>
      </div>
      {!done && (
        <div className="gch-under">
          <p className="gch-hint">press on the line, slide, release to lock<span className="gch-keys"> · or ← → (Shift for fine) and Enter</span></p>
        </div>
      )}
    </>
  );
}
