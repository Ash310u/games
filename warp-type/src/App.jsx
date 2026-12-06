import { useEffect, useState, useRef } from 'react';
import GameCanvas from './components/GameCanvas.jsx';
import ConfigBar from './components/ConfigBar.jsx';
import TypingArea from './components/TypingArea.jsx';
import LeftStats from './components/LeftStats.jsx';
import Results from './components/Results.jsx';
import { useTypingTest } from './useTypingTest.js';
import { setSound } from './sound.js';

const DEFAULTS = { mode: 'warp', time: 30, shields: 3, list: 'english', sound: true };

function loadCfg() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('warptype_cfg') || '{}') }; }
  catch { return DEFAULTS; }
}

export default function App() {
  const [cfg, setCfg] = useState(loadCfg);
  const engineRef = useRef(null);
  const t = useTypingTest(cfg, engineRef);
  const { st, onKey, restart, syncHud } = t;
  const [focused, setFocused] = useState(() => document.hasFocus());
  const [mouseUi, setMouseUi] = useState(true);

  useEffect(() => { localStorage.setItem('warptype_cfg', JSON.stringify(cfg)); setSound(cfg.sound); }, [cfg]);
  useEffect(() => { restart(); }, [cfg.mode, cfg.time, cfg.shields, cfg.list, restart]);

  useEffect(() => {
    const kd = (e) => { setMouseUi(false); onKey(e); };
    const mm = () => setMouseUi(true);
    const fo = () => setFocused(true);
    const bl = () => setFocused(false);
    window.addEventListener('keydown', kd);
    window.addEventListener('mousemove', mm);
    window.addEventListener('focus', fo);
    window.addEventListener('blur', bl);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('mousemove', mm);
      window.removeEventListener('focus', fo);
      window.removeEventListener('blur', bl);
    };
  }, [onKey]);

  const hideUi = st.status === 'running' && !mouseUi;

  return (
    <div className={`app ${hideUi ? 'focus' : ''}`}>
      <header className="fade">
        <div className="logo">warp type<small>type fast. fly faster.</small></div>
        <div className="legend-top">correct word = dodge · 5 in a row = laser · wrong word = hit</div>
      </header>
      <main className="stage">
        <LeftStats st={st} cfg={cfg} />
        <div className="play">
          <GameCanvas engineRef={engineRef} onReady={syncHud} />
          {st.status === 'done' && st.results
            ? <Results r={st.results} onRestart={restart} />
            : <TypingArea st={st} focused={focused} />}
        </div>
      </main>
      <div className="dock-wrap fade">
        <ConfigBar cfg={cfg} set={setCfg} />
      </div>
    </div>
  );
}
