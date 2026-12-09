import { useEffect, useRef, useState } from 'react';
import { sfx } from '../kit/index.js';
import { useKey, isGo } from './keys.js';
import { ask, twist } from './copy.js';
import Count from './events/Count.jsx';
import Track from './events/Track.jsx';
import Angle from './events/Angle.jsx';
import Tempo from './events/Tempo.jsx';
import Split from './events/Split.jsx';

const PARTS = { count: Count, track: Track, angle: Angle, tempo: Tempo, split: Split };

/** Plays the five events in order: instruction, the event itself, then its score. */
export default function Run({ events, onFinish }) {
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState('intro'); // intro > play > done
  const [result, setResult] = useState(null);
  const results = useRef([]);
  const armed = useRef(false); // ignore the key press that locked the answer
  const ev = events[idx], Part = PARTS[ev.id], tw = twist(ev);
  const last = idx === events.length - 1;

  useEffect(() => {
    armed.current = false;
    const t = setTimeout(() => { armed.current = true; }, 450);
    return () => clearTimeout(t);
  }, [stage, idx]);

  const start = () => { sfx.step(); setStage('play'); };
  const finishEvent = (res) => {
    results.current[idx] = res;
    setResult(res);
    setStage('done');
    if (res.score >= 60) sfx.ok(); else sfx.bad();
  };
  const next = () => {
    if (last) { onFinish(results.current); return; }
    setResult(null); setStage('intro'); setIdx(idx + 1);
  };

  useKey((e) => {
    if (!isGo(e) || e.repeat || !armed.current) return;
    e.preventDefault();
    if (stage === 'intro') start(); else next();
  }, stage !== 'play');

  return (
    <div className="gch-event" style={{ '--c': ev.color }}>
      <div className="gch-top">
        <span className="gch-step">Event {idx + 1} of {events.length}</span>
        <span className="gch-pips">{events.map((e, i) => <i key={e.id} className={i <= idx ? 'on' : ''} style={{ '--c': e.color }} />)}</span>
      </div>
      <h2 className="gch-name"><span>{ev.name}</span>{tw && <em>{tw}</em>}</h2>
      <p className="gch-ask">{ask(ev)}</p>

      {stage === 'intro' ? (
        <div className="gch-stage gch-ready">
          <button type="button" className="gch-btn primary big" onClick={(e) => { e.currentTarget.blur(); start(); }}>Ready</button>
          <p className="gch-hint gch-keys">or press Enter</p>
        </div>
      ) : (
        <Part key={idx} spec={ev.spec} done={stage === 'done'} onResult={finishEvent} />
      )}

      {stage === 'done' && result && (
        <div className="gch-under gch-result">
          <div className="gch-score"><b>{result.score}</b><span>/ 100</span></div>
          <div className="gch-why"><strong>{result.off}</strong><span>{result.note}</span></div>
          <button type="button" className="gch-btn primary" onClick={(e) => { e.currentTarget.blur(); next(); }}>{last ? 'See result' : 'Next ▶'}</button>
        </div>
      )}
    </div>
  );
}
