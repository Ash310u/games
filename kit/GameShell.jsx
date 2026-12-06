import { useCallback, useRef, useState } from 'react';
import { useFitToStage, useVisualViewport } from './fit.js';
import { KeySink } from '../typing-core/index.js';
import { useSound } from './sound.js';
import './kit.css';

/**
 * Full-page frame shared by the games: back link, title, live stats, sound
 * toggle, a centred stage and key hints. All keyboard input arrives through
 * onKey (routed via a hidden focused input, so extensions like Vimium stay quiet).
 */
const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

export default function GameShell({ title, accent = '#7c8cff', backHref, stats = [], onKey, hints = [], children, className = '' }) {
  const [focused, setFocused] = useState(false);
  const [sound, setSound] = useSound();
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  const stableKey = useCallback((e) => keyRef.current?.(e), []);
  const rootRef = useRef(null), stageRef = useRef(null), fitRef = useRef(null);
  useVisualViewport(rootRef);
  useFitToStage(stageRef, fitRef);

  return (
    <div ref={rootRef} className={`gk-root ${className}`} style={{ '--gk-accent': accent }}>
      <KeySink onKey={stableKey} onFocusChange={setFocused} />
      <header className="gk-head">
        <div className="gk-left">
          {backHref && <a className="gk-back" href={backHref}>← games</a>}
          <h1 className="gk-title">{title}</h1>
        </div>
        <div className="gk-stats">
          {stats.map((s) => (
            <div className={`gk-stat ${s.tone ?? ''}`} key={s.label}>
              <span>{s.label}</span>
              <b>{s.value}</b>
            </div>
          ))}
          <button
            className="gk-sound"
            onClick={(e) => { setSound(!sound); e.currentTarget.blur(); }}
            aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
          >{sound ? 'sound on' : 'sound off'}</button>
        </div>
      </header>
      <main ref={stageRef} className="gk-stage">
        <div ref={fitRef} className="gk-fit">{children}</div>
      </main>
      <footer className="gk-foot">
        {hints.map((h, i) => <span key={i}>{h}</span>)}
        {!focused && <span className="gk-unfocused">{coarse ? 'tap ⌨ to type' : 'click anywhere to focus'}</span>}
      </footer>
    </div>
  );
}
