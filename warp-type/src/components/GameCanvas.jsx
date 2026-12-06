import { useEffect, useRef } from 'react';
import { WarpEngine } from '../game/engine.js';

export default function GameCanvas({ engineRef, onReady }) {
  const canvas = useRef(null);
  useEffect(() => {
    const eng = new WarpEngine(canvas.current);
    engineRef.current = eng;
    onReady?.();
    return () => { eng.dispose(); if (engineRef.current === eng) engineRef.current = null; };
  }, [engineRef, onReady]);
  return (
    <div className="game pbox">
      <canvas ref={canvas} />
    </div>
  );
}
