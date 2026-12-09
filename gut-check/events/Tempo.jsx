import { useEffect, useRef, useState } from 'react';
import { tone, useSound } from '../../kit/index.js';
import { W, H } from '../puzzle.js';
import { scoreTempo } from '../score.js';
import { useKey } from '../keys.js';

const LEAD = 700;       // quiet time before the first click
const SYNC_LIMIT = 20;  // clicks played before the solo part starts regardless
const loud = () => tone(1050, 0.06, 'square', 0.14);
const quiet = () => tone(620, 0.035, 'square', 0.04);

/** Tap with the clicks, then keep the same pulse going after they stop. */
export default function Tempo({ spec, onResult, done }) {
  const beat = 60000 / spec.bpm;
  const [sound] = useSound();
  const [pulse, setPulse] = useState(0);        // changes on every click, to replay the flash
  const [sync, setSync] = useState(0);          // on-beat taps so far
  const [offsets, setOffsets] = useState(() => Array(spec.solo).fill(null));
  const [solo, setSolo] = useState(false);
  const [tapFx, setTapFx] = useState(0);
  const s = useRef({ t0: 0, played: -1, syncOff: [], syncSeen: new Set(), first: null, offs: Array(spec.solo).fill(null), over: false });

  const finish = () => {
    const st = s.current;
    if (st.over) return;
    st.over = true;
    onResult({ ...scoreTempo(spec, st.offs), offsets: st.offs });
  };

  const goSolo = (lastK) => {
    const st = s.current;
    const mean = st.syncOff.length ? st.syncOff.reduce((a, b) => a + b, 0) / st.syncOff.length : 0;
    st.first = st.t0 + (lastK + (spec.off ? 0.5 : 1)) * beat + mean;
    st.lastK = lastK;
    setSolo(true);
  };

  // the click track, and the end of the solo part
  useEffect(() => {
    const st = s.current;
    st.t0 = performance.now() + LEAD;
    const id = setInterval(() => {
      const now = performance.now();
      if (st.over) return;
      if (st.first === null || st.played < st.lastK) {
        const k = Math.floor((now - st.t0) / beat);
        if (k > st.played && k >= 0 && (st.first === null || k <= st.lastK)) {
          st.played = k; loud(); setPulse((p) => p + 1);
          st.half = false;
          if (st.first === null && k >= SYNC_LIMIT) goSolo(k);
        }
        if (spec.off && st.first === null && !st.half && st.played >= 0 && now - (st.t0 + st.played * beat) >= beat / 2) { st.half = true; quiet(); }
      }
      if (st.first !== null && now > st.first + (spec.solo - 1) * beat + beat * 0.7) finish();
    }, 4);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = () => {
    const st = s.current, now = performance.now();
    if (st.over || done) return;
    setTapFx((n) => n + 1);
    if (st.first === null) {
      const k = Math.round((now - st.t0) / beat), off = now - (st.t0 + k * beat);
      if (k < 0 || Math.abs(off) > beat * 0.25 || st.syncSeen.has(k)) return;
      st.syncSeen.add(k); st.syncOff.push(off);
      setSync(st.syncOff.length);
      if (st.syncOff.length >= spec.sync) goSolo(Math.max(k, st.played));
      return;
    }
    const j = Math.round((now - st.first) / beat), off = now - (st.first + j * beat);
    if (j < 0 || j >= spec.solo || st.offs[j] !== null) return;
    st.offs[j] = off;
    setOffsets([...st.offs]);
    if (st.offs.every((o) => o !== null)) setTimeout(finish, 250);
  };

  useKey((e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key.length === 1) { e.preventDefault(); tap(); }
  }, !done);

  const shown = done ? s.current.offs : offsets;
  const left = shown.filter((o) => o === null).length;
  const gap = 44, x0 = W / 2 - ((spec.sync + spec.solo - 1) * gap + 22) / 2, cy = 96;
  const tone3 = (o) => (o === null ? 'miss' : Math.abs(o) < beat * 0.06 ? 'good' : Math.abs(o) < beat * 0.14 ? 'near' : 'far');
  return (
    <>
      <div className="gch-stage">
        <svg viewBox={`0 0 ${W} ${H}`} className={done ? '' : 'gch-touch'} onPointerDown={(e) => { if (e.button === 0 || e.pointerType !== 'mouse') tap(); }}>
          <text className="gch-note" x={x0 + (spec.sync - 1) * gap / 2} y={cy - 38} textAnchor="middle">with the clicks</text>
          <text className="gch-note" x={x0 + 22 + (spec.sync + (spec.solo - 1) / 2) * gap} y={cy - 38} textAnchor="middle">{spec.off ? 'on the off-beats' : 'on your own'}</text>
          <path className="gch-dash" d={`M${x0 + (spec.sync - 0.5) * gap + 11} ${cy - 56} V${cy + 46}`} />
          {Array.from({ length: spec.sync }, (_, i) => <circle key={i} className={`gch-beat ${i < sync ? 'sync' : ''}`} cx={x0 + i * gap} cy={cy} r="14" />)}
          {shown.map((o, i) => (
            <g key={i}>
              <circle className={`gch-beat ${o !== null ? 'hit' : done ? 'missed' : ''}`} cx={x0 + 22 + (spec.sync + i) * gap} cy={cy} r="14" />
              {done && <text className={`gch-off ${tone3(o)}`} x={x0 + 22 + (spec.sync + i) * gap} y={cy + 40} textAnchor="middle">{o === null ? '–' : `${o > 0 ? '+' : ''}${Math.round(o)}`}</text>}
            </g>
          ))}
          {done && <text className="gch-note" x={W / 2} y={cy + 74} textAnchor="middle">milliseconds early (−) or late (+)</text>}
          {!done && (
            <g>
              {!solo && pulse > 0 && <circle key={pulse} className="gch-pulse" cx={W / 2} cy="236" r="54" />}
              <circle className="gch-drum" cx={W / 2} cy="236" r="46" />
              {tapFx > 0 && <circle key={`t${tapFx}`} className="gch-tapfx" cx={W / 2} cy="236" r="46" />}
              <text className="gch-drum-label" x={W / 2} y="243" textAnchor="middle">TAP</text>
              <text className="gch-note" x={W / 2} y={H - 22} textAnchor="middle">
                {solo ? `${left} more tap${left === 1 ? '' : 's'}` : `${spec.sync - sync} on-beat tap${spec.sync - sync === 1 ? '' : 's'} to go`}
              </text>
            </g>
          )}
        </svg>
      </div>
      {!done && (
        <div className="gch-under">
          <p className="gch-hint">{sound ? 'tap anywhere here' : 'sound is off: follow the flashing ring · tap anywhere here'}<span className="gch-keys"> · or press Space</span></p>
        </div>
      )}
    </>
  );
}
