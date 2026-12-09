import { useEffect } from 'react';
import { KeySink } from '../typing-core/index.js';
import { useSound } from '../kit/index.js';
import { emitKey } from './keys.js';

const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

/** Paper page frame for Gut Check: back link, title, sound switch and the screen. */
export default function Shell({ backHref, label, children }) {
  const [sound, setSound] = useSound();

  // Phones have no keyboard to route; a plain listener covers attached keyboards.
  useEffect(() => {
    if (!coarse) return undefined;
    window.addEventListener('keydown', emitKey);
    return () => window.removeEventListener('keydown', emitKey);
  }, []);

  return (
    <div className="gch-root">
      {!coarse && <KeySink onKey={emitKey} />}
      <header className="gch-head">
        {backHref ? <a className="gch-back" href={backHref}>← games</a> : <span />}
        <div className="gch-brand">
          <span className="gch-logo">Gut Check</span>
          {label && <span className="gch-tag">{label}</span>}
        </div>
        <button
          type="button" className="gch-sound"
          onClick={(e) => { setSound(!sound); e.currentTarget.blur(); }}
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
        >{sound ? 'sound on' : 'sound off'}</button>
      </header>
      <main className="gch-main">{children}</main>
    </div>
  );
}
