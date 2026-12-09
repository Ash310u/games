import { mulberry32, dice } from './rng.js';

// Every event is drawn in the same 640 x 360 box.
export const W = 640, H = 360;
export const GROUND = 318;
export const LINE = { x0: 60, x1: 580, y: 190 };
export const PIVOT = { x: 320, y: 205, r: 130 };

export const EVENTS = [
  { id: 'count', name: 'Count', color: '#ffd23f' },
  { id: 'track', name: 'Track', color: '#ff5d73' },
  { id: 'angle', name: 'Angle', color: '#4cc9f0' },
  { id: 'tempo', name: 'Tempo', color: '#57cc99' },
  { id: 'split', name: 'Split', color: '#b388ff' },
];

const TWIST = 0.3; // chance that an event gets its harder variant

function countSpec(d) {
  const drift = d.chance(TWIST);
  const n = d.int(drift ? 16 : 22, drift ? 48 : 72);
  const dots = [];
  let guard = 0;
  while (dots.length < n && guard++ < 6000) {
    const x = d.range(24, W - 24), y = d.range(24, H - 24);
    if (dots.every((p) => Math.hypot(p.x - x, p.y - y) > 17)) {
      const a = d.range(0, Math.PI * 2), sp = d.range(50, 110);
      dots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
    }
  }
  return { n: dots.length, dots, drift, showMs: drift ? 2500 : 2000 };
}

/** Flight of the ball as points over time, with optional bouncing side walls. */
export function flight({ x0, y0, vx, vy, g, walls }) {
  const pts = [];
  let x = x0, y = y0, dx = vx, dy = vy, t = 0;
  const dt = 1 / 120;
  while (t < 12) {
    pts.push({ t, x, y });
    x += dx * dt; dy += g * dt; y += dy * dt; t += dt;
    if (walls) {
      if (x < 12) { x = 24 - x; dx = -dx; }
      if (x > W - 12) { x = 2 * (W - 12) - x; dx = -dx; }
    }
    if (y >= GROUND && dy > 0) { pts.push({ t, x, y: GROUND }); break; }
  }
  return pts;
}

function trackSpec(d) {
  const walls = d.chance(TWIST);
  for (let tries = 0; tries < 200; tries++) {
    const fromLeft = d.chance(0.5);
    const g = walls ? d.range(190, 260) : d.range(420, 620);
    const launch = {
      x0: fromLeft ? d.range(30, 90) : W - d.range(30, 90),
      y0: GROUND - d.range(0, 60),
      vx: (fromLeft ? 1 : -1) * d.range(walls ? 240 : 110, walls ? 380 : 260),
      vy: -d.range(walls ? 230 : 380, walls ? 320 : 540),
      g, walls,
    };
    const pts = flight(launch);
    const last = pts[pts.length - 1];
    const top = Math.min(...pts.map((p) => p.y));
    const inside = pts.every((p) => p.x > 4 && p.x < W - 4);
    if (last.y < GROUND || top < 14 || !inside) continue;
    if (last.x < 40 || last.x > W - 40 || last.t < 1.3 || last.t > 4.2) continue;
    if (Math.abs(last.x - launch.x0) < 110) continue;
    return { ...launch, land: last.x, time: last.t, hideAt: last.t * d.range(0.4, 0.52) };
  }
  // a known good throw, in case the dice never produce one
  const safe = { x0: 60, y0: GROUND, vx: 180, vy: -470, g: 520, walls: false };
  const pts = flight(safe), last = pts[pts.length - 1];
  return { ...safe, land: last.x, time: last.t, hideAt: last.t * 0.45 };
}

function angleSpec(d) {
  const wind = d.chance(TWIST);
  let target;
  do { target = wind ? d.int(385, 690) : d.int(12, 348); } while (target % 45 === 0);
  return { target, wind };
}

function tempoSpec(d) {
  const off = d.chance(TWIST);
  return { bpm: off ? d.int(66, 92) : d.int(72, 132), off, solo: 8, sync: 4 };
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function splitSpec(d) {
  let num, den;
  do { den = d.int(3, 9); num = d.int(1, den - 1); } while (gcd(num, den) !== 1);
  const from = d.pick(['left', 'right']);
  const share = from === 'left' ? num / den : 1 - num / den;
  return { num, den, from, x: LINE.x0 + share * (LINE.x1 - LINE.x0) };
}

const MAKERS = { count: countSpec, track: trackSpec, angle: angleSpec, tempo: tempoSpec, split: splitSpec };

/** The five event setups for a seed. A puzzle number always gives the same five. */
export function makePuzzle(seed) {
  return EVENTS.map((ev, i) => {
    const d = dice(mulberry32(Math.imul(seed + 1, 2654435761) ^ Math.imul(i + 1, 40503)));
    for (let k = 0; k < 8; k++) d.r(); // let the stream settle so close seeds don't look alike
    return { ...ev, spec: MAKERS[ev.id](d) };
  });
}

export const dailyPuzzle = (no) => makePuzzle(no);
export const practicePuzzle = () => makePuzzle(1e6 + Math.floor(Math.random() * 1e9));
