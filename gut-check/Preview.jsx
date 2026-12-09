import { useEffect, useState } from 'react';
import './preview.css';

// Card preview: flips through the five events like pages of a sketchbook.
const PAGES = [
  { name: 'Count', color: '#ffd23f', art: (
    <g fill="#2a2a35">{[[30, 22], [62, 40], [96, 18], [128, 46], [158, 24], [44, 62], [84, 70], [118, 78], [150, 66], [22, 84], [70, 92], [140, 94], [104, 44], [172, 84]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" />)}</g>
  ) },
  { name: 'Track', color: '#ff5d73', art: (
    <g fill="none" stroke="#2a2a35" strokeLinecap="round">
      <path d="M14 92 Q 60 -30 104 38" strokeWidth="2" strokeDasharray="1 6" stroke="#6f6a5e" />
      <circle cx="104" cy="38" r="7" fill="#ff5d73" strokeWidth="2.4" />
      <path d="M6 96 q45 -3 90 0 t90 0" strokeWidth="2.6" />
      <path d="M140 88 l14 14 M154 88 l-14 14" stroke="#ff5d73" strokeWidth="4" />
    </g>
  ) },
  { name: 'Angle', color: '#4cc9f0', art: (
    <g fill="none" stroke="#2a2a35" strokeLinecap="round">
      <path d="M90 84 H176" strokeWidth="2" strokeDasharray="6 6" stroke="#6f6a5e" />
      <path d="M118 84 A28 28 0 0 0 76 59.8" stroke="#4cc9f0" strokeWidth="3.4" />
      <path d="M90 84 L52 18" strokeWidth="3.6" />
      <circle cx="52" cy="18" r="8" fill="#4cc9f0" strokeWidth="2.4" />
      <circle cx="90" cy="84" r="4" fill="#2a2a35" />
    </g>
  ) },
  { name: 'Tempo', color: '#57cc99', art: (
    <g stroke="#2a2a35" strokeWidth="2.6">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={22 + i * 25} cy="36" r="8" fill={i < 3 ? '#2a2a35' : i < 5 ? '#57cc99' : '#fff'} />)}
      <circle cx="96" cy="78" r="17" fill="#fff" />
    </g>
  ) },
  { name: 'Split', color: '#b388ff', art: (
    <g fill="none" stroke="#2a2a35" strokeLinecap="round">
      <path d="M16 62 q40 -3 80 0 t80 0" strokeWidth="3.6" />
      <path d="M16 50 V74 M176 50 V74" strokeWidth="3" />
      <path d="M84 42 V82" stroke="#b388ff" strokeWidth="4.4" />
      <path d="M76 28 h16 l-8 11 z" fill="#b388ff" strokeWidth="2.2" strokeLinejoin="round" />
    </g>
  ) },
];

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Preview({ active }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!active || reduced()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % PAGES.length), 1500);
    return () => clearInterval(t);
  }, [active]);
  const page = PAGES[i];
  return (
    <div className="pv-gch-root" style={{ '--c': page.color }}>
      <div className="pv-gch-top">
        <b key={page.name}><span>{page.name}</span></b>
        <span className="pv-gch-pips">{PAGES.map((p, k) => <i key={p.name} className={k <= i ? 'on' : ''} style={{ '--c': p.color }} />)}</span>
      </div>
      <div className="pv-gch-stage">
        <svg key={page.name} viewBox="0 0 192 108">{page.art}</svg>
      </div>
    </div>
  );
}
