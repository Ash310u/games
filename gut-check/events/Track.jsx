import { useMemo, useRef, useState } from 'react';
import { useRaf, sfx } from '../../kit/index.js';
import { W, H, GROUND, flight } from '../puzzle.js';
import { scoreTrack } from '../score.js';
import { useKey, isGo } from '../keys.js';
import { useDrag, clamp } from '../pointer.js';

const EDGE = 14;

/** A ball flies, vanishes mid-air, and the player marks where it will land. */
export default function Track({ spec, onResult, done }) {
  const pts = useMemo(() => flight(spec), [spec]);
  const [t, setT] = useState(0);
  const [mark, setMark] = useState(null);
  const time = useRef(0);
  const hidden = t >= spec.hideAt;

  useRaf((dt) => { time.current += dt; setT(time.current); }, !hidden);

  const lock = (x) => {
    if (done || !hidden || x === null) return;
    sfx.pop();
    onResult(scoreTrack(spec, x, W - EDGE * 2));
  };

  const drag = useDrag({
    enabled: hidden && !done,
    onMove: (p) => setMark(clamp(p.x, EDGE, W - EDGE)),
    onRelease: (p) => { const x = clamp(p.x, EDGE, W - EDGE); setMark(x); lock(x); },
  });

  useKey((e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const step = (e.shiftKey ? 2 : 9) * (e.key === 'ArrowLeft' ? -1 : 1);
      setMark((m) => clamp((m ?? W / 2) + step, EDGE, W - EDGE));
    } else if (isGo(e)) {
      e.preventDefault();
      lock(mark);
    }
  }, hidden && !done);

  const ball = pts[Math.min(pts.length - 1, Math.floor(t * 120))];
  const path = pts.filter((_, i) => i % 4 === 0).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return (
    <>
      <div className="gch-stage">
        <svg viewBox={`0 0 ${W} ${H}`} className={hidden && !done ? 'gch-touch' : ''} {...drag}>
          {spec.walls && <path className="gch-ink gch-thick" d={`M5 20 V${GROUND} M${W - 5} 20 V${GROUND}`} />}
          <path className="gch-ink" d={`M4 ${GROUND + 9} q80 -4 158 0 t158 0 t158 0 t158 0`} />
          {done && <polyline className="gch-truth-path" points={path} />}
          {done && <circle className="gch-truth-fill" cx={spec.land} cy={GROUND} r="9" />}
          {!hidden && <circle className="gch-ball" cx={ball.x} cy={ball.y - 9} r="10" />}
          {hidden && !done && mark === null && <text className="gch-note" x={W / 2} y={H / 2 - 20} textAnchor="middle">gone… where will it land?</text>}
          {mark !== null && (
            <g>
              <path className="gch-mark" d={`M${mark - 11} ${GROUND - 2} l22 22 M${mark + 11} ${GROUND - 2} l-22 22`} />
              {!done && <path className="gch-guide" d={`M${mark} 24 V${GROUND - 8}`} />}
            </g>
          )}
        </svg>
      </div>
      {!done && (
        <div className="gch-under">
          <p className="gch-hint">{hidden ? <>press on the ground, slide, release to lock<span className="gch-keys"> · or ← → and Space</span></> : spec.walls ? 'watch it… the side walls bounce' : 'watch the ball…'}</p>
        </div>
      )}
    </>
  );
}
