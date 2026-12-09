import { useRef, useState } from 'react';
import { sfx } from '../../kit/index.js';
import { W, H, PIVOT } from '../puzzle.js';
import { scoreAngle } from '../score.js';
import { useKey, isGo } from '../keys.js';
import { useDrag, clamp } from '../pointer.js';

const rad = (deg) => (deg * Math.PI) / 180;
const tip = (deg, r = PIVOT.r) => ({ x: PIVOT.x + r * Math.cos(rad(deg)), y: PIVOT.y - r * Math.sin(rad(deg)) });

/** The trail from 0 up to the current angle; it winds outward so full turns stay visible. */
function trail(deg) {
  const out = [];
  for (let a = 0; a <= deg; a += 4) { const p = tip(a, 30 + a * 0.05); out.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`); }
  const end = tip(deg, 30 + deg * 0.05);
  out.push(`${end.x.toFixed(1)},${end.y.toFixed(1)}`);
  return out.join(' ');
}

/** Swing a line to an exact angle, counterclockwise from the dashed line. */
export default function Angle({ spec, onResult, done }) {
  const max = spec.wind ? 720 : 359.9;
  const [angle, setAngle] = useState(0);
  const cur = useRef(0);
  const set = (v) => { cur.current = clamp(v, 0, max); setAngle(cur.current); };

  const lock = () => {
    if (done || cur.current <= 0) return;
    sfx.pop();
    onResult(scoreAngle(spec, cur.current));
  };

  // follow the pointer by the shortest turn, so winding past 360 keeps counting
  const follow = (p) => {
    if (Math.hypot(p.x - PIVOT.x, p.y - PIVOT.y) < 14) return;
    const at = (Math.atan2(PIVOT.y - p.y, p.x - PIVOT.x) * 180) / Math.PI;
    const delta = ((((at - cur.current) % 360) + 540) % 360) - 180;
    set(cur.current + delta);
  };
  const drag = useDrag({ enabled: !done, onMove: follow, onRelease: (p) => { follow(p); lock(); } });

  useKey((e) => {
    const up = e.key === 'ArrowLeft' || e.key === 'ArrowUp', dn = e.key === 'ArrowRight' || e.key === 'ArrowDown';
    if (up || dn) { e.preventDefault(); set(cur.current + (e.shiftKey ? 0.5 : 3) * (up ? 1 : -1)); }
    else if (isGo(e)) { e.preventDefault(); lock(); }
  }, !done);

  const end = tip(angle), truth = tip(spec.target);
  return (
    <>
      <div className="gch-stage">
        <svg viewBox={`0 0 ${W} ${H}`} className={done ? '' : 'gch-touch'} {...drag}>
          <text className="gch-big gch-target" x="26" y="62">{spec.target}°</text>
          <path className="gch-dash" d={`M${PIVOT.x} ${PIVOT.y} H${PIVOT.x + PIVOT.r + 60}`} />
          {angle > 0 && <polyline className="gch-trail" points={trail(angle)} />}
          {done && <path className="gch-truth-line" d={`M${PIVOT.x} ${PIVOT.y} L${truth.x} ${truth.y}`} />}
          <path className="gch-ink gch-thick" d={`M${PIVOT.x} ${PIVOT.y} L${end.x} ${end.y}`} />
          <circle className="gch-handle" cx={end.x} cy={end.y} r="13" />
          <circle className="gch-ink-fill" cx={PIVOT.x} cy={PIVOT.y} r="6" />
          {spec.wind && !done && <text className="gch-note" x={W - 22} y={H - 18} textAnchor="end">turns so far: {Math.floor(angle / 360)}</text>}
        </svg>
      </div>
      {!done && (
        <div className="gch-under">
          <p className="gch-hint">drag the handle, release to lock<span className="gch-keys"> · or ← → (Shift for fine) and Enter</span></p>
        </div>
      )}
    </>
  );
}
