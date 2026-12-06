import { useEffect, useRef, useState } from 'react';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import { WarpEngine } from './game/engine.js';
import './preview.css';

// Self-playing demo of the real engine: words are "typed" on a timer, each
// finished word resolves its obstacle (dodge / laser / rare hit).
const WORDS = ['warp', 'orbit', 'pixel', 'laser', 'drift', 'comet', 'nova', 'flux', 'quasar', 'rocket', 'star', 'void'];
const CHAR_MS = 105;      // ~95 wpm
const WORD_GAP_MS = 140;  // pause on space between words
const CYCLE = 12;         // words between warp bursts

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const canvas = useRef(null);
  const eng = useRef(null);
  const drv = useRef({ w: 0, c: 0, n: 0 }); // typing position survives pause/resume
  const [typed, setTyped] = useState({ w: 0, c: 0, fx: '' });

  // engine lifetime
  useEffect(() => {
    const e = new WarpEngine(canvas.current);
    e.setHud({ maxShields: 0, score: 0, combo: 0 }); // HUD hidden: keeps the badge corner calm
    e.start();
    e.setWpm(70);
    cancelAnimationFrame(e.raf); e.raf = 0;
    if (reduced()) {
      // static frame: obstacle lined up, ship mid-run
      e.setTrack(0.55); e.vtrack = 0.55;
      for (let i = 0; i < 60; i++) e.update(1 / 60);
      e.parts = e.parts.slice(-30);
      e.draw();
      setTyped({ w: 0, c: 3, fx: '' });
    }
    eng.current = e;
    return () => { e.dispose(); eng.current = null; };
  }, []);

  // pause / resume the engine loop + typing driver
  useEffect(() => {
    const e = eng.current;
    if (!e || !active || reduced()) return undefined;
    e.last = performance.now();
    e.raf = requestAnimationFrame(e.loop);

    let { w, c, n } = drv.current, timer = 0;
    const word = () => WORDS[w % WORDS.length];
    const step = () => {
      const len = word().length;
      c++;
      e.setTrack(n + c / (len + 1));
      if (c <= len) {
        setTyped({ w, c, fx: '' });
        timer = setTimeout(step, CHAR_MS + ((w * 7 + c * 13) % 5) * 12);
        return;
      }
      // word done
      const k = n;
      const kind = k % 7 === 5 ? 'hit' : k % 4 === 3 ? 'laser' : 'dodge';
      e.setTrack(n + 1);
      e.resolve(n, kind);
      setTyped({ w, c: len, fx: kind });
      n++; w++; c = 0;
      // every CYCLE words: a short warp burst (stars streak), then carry on forever
      if (n % CYCLE === 0) e.warp = 0.9;
      timer = setTimeout(step, WORD_GAP_MS + 260);
    };
    timer = setTimeout(step, 300);
    return () => {
      clearTimeout(timer);
      drv.current = { w, c, n };
      cancelAnimationFrame(e.raf); e.raf = 0;
    };
  }, [active]);

  const cur = WORDS[typed.w % WORDS.length];
  const next = WORDS[(typed.w + 1) % WORDS.length];
  return (
    <div className="pv-wt-root">
      <canvas ref={canvas} className="pv-wt-canvas" />
      <div className="pv-wt-scan" />
      <div className={`pv-wt-tape ${typed.fx ? `is-${typed.fx}` : ''}`}>
        <span className="pv-wt-word">
          <span className="pv-wt-done">{cur.slice(0, typed.c)}</span>
          <span className="pv-wt-caret" />
          <span className="pv-wt-todo">{cur.slice(typed.c)}</span>
        </span>
        <span className="pv-wt-next">{next}</span>
        <span className="pv-wt-tag">{typed.fx === 'laser' ? 'ZAP' : typed.fx === 'hit' ? 'HIT' : typed.fx === 'dodge' ? 'DODGE' : ''}</span>
      </div>
    </div>
  );
}
