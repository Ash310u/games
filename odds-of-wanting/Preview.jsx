import { useEffect, useState } from 'react';
import './preview.css';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Card preview: the button gets pressed, the numbers spin, a split lands.
export default function Preview({ active }) {
  const [yes, setYes] = useState(63);
  const [tick, setTick] = useState(8);
  useEffect(() => {
    if (!active || reduced()) return undefined;
    const t = setInterval(() => setTick((n) => (n + 1) % 16), 130);
    return () => clearInterval(t);
  }, [active]);
  const spinning = tick < 7;
  useEffect(() => { if (spinning) setYes(Math.floor(Math.random() * 101)); }, [tick, spinning]);
  const side = spinning ? '' : yes >= 50 ? 'yes' : 'no';
  return (
    <div className={`pv-odw-root ${side}`}>
      <div className="pv-odw-side y"><b>YES</b><span>{yes}%</span></div>
      <div className={`pv-odw-btn${spinning ? ' down' : ''}`}><i /><em>ODDS</em></div>
      <div className="pv-odw-side n"><b>NO</b><span>{100 - yes}%</span></div>
    </div>
  );
}
