// Hand-drawn doodles and pixel sprites that decorate the sketchbook pages.

const ink = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' };

export function Arrow({ className = '', flip = false }) {
  return (
    <svg className={className} viewBox="0 0 120 70" width="120" height="70" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path {...ink} d="M6 12c22 -6 52 0 70 16c10 9 16 18 20 30" />
      <path {...ink} d="M84 50l12 10l6 -15" />
    </svg>
  );
}

export function Squiggle({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true">
      <path {...ink} strokeWidth="3.2" d="M3 11c14 -8 22 6 36 0s22 -8 36 -1s24 8 38 0s22 -8 36 -1s24 8 36 1s20 -4 32 -3" />
    </svg>
  );
}

export function Star({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <path {...ink} d="M20 4l4.6 10.6l11.4 1.2l-8.6 7.6l2.6 11.2l-10 -6l-10 6l2.6 -11.2l-8.6 -7.6l11.4 -1.2z" />
    </svg>
  );
}

export function Spark({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">
      <path {...ink} d="M15 3v8M15 19v8M3 15h8M19 15h8M7 7l4 4M19 19l4 4M23 7l-4 4M7 23l4 -4" />
    </svg>
  );
}

const PIX = { k: '#2a2a35', y: '#ffd23f', r: '#ff5d73', b: '#4cc9f0', g: '#57cc99', w: '#ffffff', p: '#b388ff', o: '#ff9f1c' };

/** Draws rows like ['..kk..', '.kyyk.'] as crisp pixel squares. */
export function Pixels({ rows, size = 4, className = '', title }) {
  const w = rows[0].length, h = rows.length;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} width={w * size} height={h * size} shapeRendering="crispEdges" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={PIX[c]} />)))}
    </svg>
  );
}

export const HEART = ['.kk.kk.', 'krrkrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];
export const GAMEPAD = [
  '..kkkkkkkk..',
  '.kbbbbbbbbk.',
  'kbbkbbbbybbk',
  'kbkkkbbyrybk',
  'kbbkbbbbybbk',
  'kbbbbkkbbbbk',
  '.kbbk..kbbk.',
  '..kk....kk..',
];
export const ROCKET = [
  '....kk....',
  '...kwwk...',
  '..kwbbwk..',
  '..kwbbwk..',
  '..kwwwwk..',
  '.kkwwwwkk.',
  'krkwwwwkrk',
  'krkkkkkkrk',
  '...kook...',
  '....oo....',
];
export const COFFEE = [
  '..k.k.k...',
  '...k.k....',
  'kkkkkkkk..',
  'kwwwwwwkkk',
  'kwoooowk.k',
  'kwoooowkkk',
  'kwwwwwwk..',
  '.kkkkkk...',
];
