import { useEffect, useRef, useState } from 'react';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import { KeySink, TypingTape, setSoundEnabled } from '../typing-core/index.js';
import { useFitToStage, useVisualViewport } from '../kit/fit.js';
import GameCanvas from './components/GameCanvas.jsx';
import ConfigBar from './components/ConfigBar.jsx';
import LeftStats from './components/LeftStats.jsx';
import Results from './components/Results.jsx';
import { useWarpGame } from './useWarpGame.js';
import './warp-type.css';

const DEFAULTS = { mode: 'warp', time: 30, shields: 3, list: 'english', sound: true };

function loadCfg() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('warptype_cfg') || '{}') }; }
  catch { return DEFAULTS; }
}

export default function WarpType({ backHref }) {
  const [cfg, setCfg] = useState(loadCfg);
  const engineRef = useRef(null);
  const rootRef = useRef(null), areaRef = useRef(null), fitRef = useRef(null);
  useVisualViewport(rootRef);
  useFitToStage(areaRef, fitRef, { keepWidth: true });
  const { st, onKey, restart, syncHud } = useWarpGame(cfg, engineRef);
  const [focused, setFocused] = useState(false);
  const [mouseUi, setMouseUi] = useState(true);

  useEffect(() => { localStorage.setItem('warptype_cfg', JSON.stringify(cfg)); setSoundEnabled(cfg.sound); }, [cfg]);
  useEffect(() => { restart(); }, [cfg.mode, cfg.time, cfg.shields, cfg.list, restart]);
  useEffect(() => {
    const mm = () => setMouseUi(true);
    window.addEventListener('mousemove', mm);
    return () => window.removeEventListener('mousemove', mm);
  }, []);

  const handleKey = useRef(null);
  handleKey.current = (e) => { setMouseUi(false); onKey(e); };
  const [keyHandler] = useState(() => (e) => handleKey.current(e));

  const hideUi = st.status === 'running' && !mouseUi;

  return (
    <div ref={rootRef} className={`wt-root ${hideUi ? 'focus' : ''}`}>
      <KeySink onKey={keyHandler} onFocusChange={setFocused} />
      <header className="fade">
        <div className="logo">
          {backHref && <a className="back" href={backHref}>‹ games</a>}
          warp type<small>type fast. fly faster.</small>
        </div>
        <div className="legend-top">correct word = dodge · 5 in a row = laser · wrong word = hit</div>
      </header>
      <div ref={areaRef} className="wt-area"><div ref={fitRef} className="wt-fit">
      <main className="stage">
        <LeftStats st={st} cfg={cfg} />
        <div className="play">
          <GameCanvas engineRef={engineRef} onReady={syncHud} />
          {st.status === 'done' && st.results
            ? <Results r={st.results} onRestart={restart} />
            : <TypingTape st={st} focused={focused} />}
        </div>
      </main>
      </div></div>
      <div className="dock-wrap fade">
        <ConfigBar cfg={cfg} set={setCfg} />
      </div>
    </div>
  );
}
