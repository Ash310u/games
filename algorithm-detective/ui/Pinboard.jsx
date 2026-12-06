import { useLayoutEffect, useRef, useState } from 'react';
import { KINDS, KIND_LABEL } from '../logic.js';
import Footage from './Footage.jsx';
import { WitnessNote, TimingNote, MemoryNote, FingerprintsNote, InterrogationNote } from './Notes.jsx';

// note slots on the cork, in % of the board: [left, top, width, height, rotation]
const SLOTS = {
  witness: [2.2, 4, 30.5, 44, -1.8],
  footage: [34.8, 3, 30.5, 45, 1.2],
  timing: [67.3, 5, 30.5, 43, -0.9],
  memory: [2.6, 53, 30.5, 43, 1.4],
  fingerprints: [35.2, 52, 30.5, 45, -1.3],
  interrogation: [67.6, 53, 30.5, 43, 1.8],
};
const pinAt = (k) => [SLOTS[k][0] + SLOTS[k][2] / 2, SLOTS[k][1] + 1.6];

/** Red string between pins, in the order the evidence was opened (drawn in board pixels). */
function Strings({ order, size }) {
  const [W, H] = size;
  if (!W) return null;
  const segs = [];
  for (let i = 1; i < order.length; i++) {
    const [a, b] = pinAt(order[i - 1]), [c, d] = pinAt(order[i]);
    const x1 = (a * W) / 100, y1 = (b * H) / 100, x2 = (c * W) / 100, y2 = (d * H) / 100;
    const sag = 30 + Math.abs(x2 - x1) * 0.1;
    segs.push(<path key={`${order[i - 1]}-${order[i]}`} pathLength="1" d={`M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + sag} ${x2} ${y2}`} />);
  }
  return <svg className="ad-strings" viewBox={`0 0 ${W} ${H}`}>{segs}</svg>;
}

function useSize(ref) {
  const [size, setSize] = useState([0, 0]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight]));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export default function Pinboard({ cs, experiments, zoom, chooser, footRef, onOpen, onPick }) {
  const order = cs.trail.map((s) => s.kind).filter((k, i, a) => a.indexOf(k) === i);
  const ref = useRef(null);
  const size = useSize(ref);
  return (
    <div className="ad-board" ref={ref}>
      <div className="ad-cork" />
      {KINDS.map((k, i) => {
        const [l, t, w, h, r] = SLOTS[k];
        const e = cs.opened[k];
        const style = { left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%`, '--rot': `${r}deg` };
        if (!e) {
          return (
            <button key={k} className="ad-slot" style={style} onClick={() => onOpen(k)}>
              <span className="ad-slot-n">{i + 1}</span>
              <span>{KIND_LABEL[k]}</span>
            </button>
          );
        }
        return (
          <div key={k} className={`ad-note ad-note-${k}${zoom === k ? ' zoom' : ''}`} style={style} onClick={() => onOpen(k, true)}>
            <span className="ad-pin" />
            <div className="ad-note-head"><span>{i + 1} · {KIND_LABEL[k]}</span>{k === 'footage' && <em>cam {(cs.file % 7) + 2}</em>}</div>
            <FitBody dep={`${e.pending}-${zoom === k}-${k === 'interrogation' ? cs.experiments.length : ''}`} base={zoom === k ? 15 : 12}>
              {e.pending ? <div className="ad-developing">developing…</div> : <NoteBody kind={k} e={e} cs={cs} experiments={experiments} footRef={footRef} big={zoom === k} />}
            </FitBody>
          </div>
        );
      })}
      <Strings order={order} size={size} />
      {zoom && <div className="ad-zoom-veil" onClick={() => onOpen(zoom, true)} />}
      {chooser && (
        <div className="ad-chooser">
          <div className="ad-chooser-card">
            <div className="ad-chooser-head">INTERROGATION · choose an experiment</div>
            <div className="ad-chooser-sub">{cs.experiments.length ? 'another experiment costs another ★' : 'costs one ★ — the suspect runs it on a fresh input'}</div>
            {experiments.map((x, i) => {
              const done = cs.experiments.some((r) => r.id === x.id);
              return (
                <button key={x.id} className={`ad-chooser-row${done ? ' done' : ''}`} onClick={() => onPick(i)}>
                  <kbd>{i + 1}</kbd><b>{x.label}</b><span>{done ? 'already run' : x.desc}</span>
                </button>
              );
            })}
            <div className="ad-chooser-foot"><kbd>6</kbd> or <kbd>Backspace</kbd> to close</div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Note body that shrinks its type until the content fits on the paper. */
function FitBody({ dep, base, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      let fs = base;
      el.style.fontSize = `${fs}px`;
      while (el.scrollHeight > el.clientHeight + 1 && fs > 8.5) { fs -= 0.5; el.style.fontSize = `${fs}px`; }
    };
    fit();
    const ro = new ResizeObserver(fit); // re-fit while a note zooms in or out
    ro.observe(el);
    return () => ro.disconnect();
  }, [dep, base]);
  return <div className="ad-note-body" ref={ref}>{children}</div>;
}

function NoteBody({ kind, e, cs, experiments, footRef, big }) {
  switch (kind) {
    case 'witness': return <WitnessNote lines={cs.witness} by={cs.witnessBy} shaky={!!cs.herring} />;
    case 'footage': return <Footage ref={footRef} data={e.data} big={big} />;
    case 'timing': return <TimingNote lab={e.data} />;
    case 'memory': return <MemoryNote mem={e.data} />;
    case 'fingerprints': return <FingerprintsNote fps={e.data} />;
    case 'interrogation': return <InterrogationNote runs={cs.experiments} experiments={experiments} />;
    default: return null;
  }
}
