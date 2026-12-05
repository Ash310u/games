// Pixel side-scroller that visualises the typing test.
// Each word in the test owns one obstacle. The obstacle for word k reaches the
// ship exactly when word k is submitted; the result of that word decides the
// outcome (dodge / laser / hit). Maneuvers are purely cosmetic.

import { FONT, PAL } from './pixels.js';
import { SHIP, FLAME, ROCK, BIG, MINE, ENEMY, SAT } from './sprites.js';

// Logical space: x = flight direction (forward), y = lateral.
// Horizontal layout draws it as-is; vertical layout rotates it so the ship flies up.
export const DIMS = { h: { len: 400, lat: 110 }, v: { len: 240, lat: 150 } };
let W = 320, H = 96, LANE = 52;      // active logical dims (set per engine)
const SHIP_X = 54;
const GAP = 64;          // pixels between consecutive word-obstacles
const AHEAD = 26;        // where an obstacle sits when its word is complete

const KINDS = [
  { k: 'rock', spr: ROCK, w: 8, h: 8 },
  { k: 'big', spr: BIG, w: 12, h: 12 },
  { k: 'mine', spr: MINE, w: 7, h: 7 },
  { k: 'enemy', spr: ENEMY, w: 10, h: 7 },
  { k: 'sat', spr: SAT, w: 7, h: 5 },
];

function hash(n) {
  let x = (n + 1) * 2654435761;
  x ^= x >>> 15; x = Math.imul(x, 2246822507); x ^= x >>> 13;
  return x >>> 0;
}

export class WarpEngine {
  constructor(canvas, vertical = false) {
    this.c = canvas;
    this.vertical = vertical;
    const d = DIMS[vertical ? 'v' : 'h'];
    this.LW = d.len; this.LH = d.lat; this.lane = Math.round(d.lat * 0.54);
    canvas.width = vertical ? d.lat : d.len;
    canvas.height = vertical ? d.len : d.lat;
    this.dims();
    this.g = canvas.getContext('2d');
    this.g.imageSmoothingEnabled = false;
    this.hud = { shields: 3, maxShields: 3, score: 0, combo: 0 };
    this.stars = Array.from({ length: 70 }, (_, i) => ({
      x: Math.random() * W, y: 12 + Math.random() * (H - 14), l: i % 3,
    }));
    this.planet = buildPlanet();
    this.nebula = buildNebula();
    this.reset();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  dispose() { cancelAnimationFrame(this.raf); }

  dims() { W = this.LW; H = this.LH; LANE = this.lane; }

  reset() {
    this.dims();
    this.mode = 'idle';
    this.track = 0; this.vtrack = 0; this.wpm = 0;
    this.attached = new Map();
    this.resolved = new Set();
    this.free = [];
    this.parts = [];
    this.texts = [];
    this.lasers = [];
    this.ship = { y: LANE, vy: 0, ty: 0, hold: 0, roll: 1, inv: 0 };
    this.shake = 0; this.flash = 0; this.warp = 0; this.banner = null;
    this.t = 0;
  }

  // ---- inputs from the typing test ----
  setTrack(t) { this.track = t; }
  setWpm(w) { this.wpm = w; }
  setHud(h) { Object.assign(this.hud, h); }
  start() { this.mode = 'run'; }

  checkpoint(label) {
    this.banner = { s: label, t: 2 };
    this.warp = 1.2;
  }

  finish(reason) {
    if (reason === 'destroyed') {
      this.mode = 'dead';
      const s = this.ship;
      this.burst(SHIP_X + 8, s.y, 70, [7, 10, 9, 8, 5, 6], 70);
      this.shake = 0.6; this.flash = 0.3;
      this.banner = { s: 'HULL BREACH', t: 99, c: 8 };
    } else if (reason === 'complete') {
      this.mode = 'complete'; this.warp = 3;
      this.banner = { s: 'WARP COMPLETE', t: 99, c: 10 };
    } else {
      this.mode = 'stopped';
      this.banner = { s: reason === 'time' ? 'TIME UP' : 'MISSION ABORTED', t: 99, c: 12 };
    }
  }

  resolve(k, kind) {
    if (this.resolved.has(k)) return;
    this.resolved.add(k);
    let o = this.attached.get(k);
    this.attached.delete(k);
    if (!o) {
      if (kind === 'hit') this.hitShip();
      return;
    }
    o.vx = -150;
    if (kind === 'laser') {
      this.lasers.push({ y: this.ship.y, x1: o.x + o.w / 2, t: 0.15 });
      this.burst(o.x + o.w / 2, o.y + o.h / 2, 22, [10, 9, 8, 7]);
      this.text('ZAP', o.x - 2, o.y - 6, 10);
      return;
    }
    o.fate = kind;
    this.free.push(o);
    if (kind === 'dodge') this.maneuver(o);
  }

  maneuver(o) {
    const s = this.ship;
    const oc = o.y + o.h / 2;
    // swerve away from the obstacle; if already offset, keep going that way
    let dir = s.ty !== 0 ? Math.sign(s.ty) : (oc >= s.y ? -1 : 1);
    s.ty = dir * 22;
    s.hold = 0.42;
    if (Math.random() < 0.35 && s.roll >= 1) s.roll = 0; // barrel roll
  }

  hitShip() {
    const s = this.ship;
    s.inv = 0.8; this.shake = 0.3; this.flash = 0.15;
    s.vy += (Math.random() < 0.5 ? -1 : 1) * 90;
    this.burst(SHIP_X + 10, s.y, 24, [9, 10, 8, 5]);
    this.text('HIT', SHIP_X + 2, s.y - 14, 8);
  }

  burst(x, y, n, cols, sp = 45) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = sp * (0.2 + Math.random());
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.3 + Math.random() * 0.6, c: cols[i % cols.length] });
    }
  }
  text(s, x, y, c) { this.texts.push({ s, x, y, c, l: 0.8 }); }

  // ---- simulation ----
  loop = (now) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.update(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  update(dt) {
    this.dims();
    this.t += dt;
    this.vtrack += (this.track - this.vtrack) * Math.min(1, dt * 9);
    this.shake -= dt; this.flash -= dt; this.warp -= dt;
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }

    const speed = this.mode === 'dead' ? 6 : 14 + this.wpm * 1.6 + (this.warp > 0 ? 220 : 0);
    for (const st of this.stars) {
      st.x -= speed * [0.25, 0.55, 1][st.l] * dt;
      if (st.x < -6) { st.x = W + Math.random() * 10; st.y = 12 + Math.random() * (H - 14); }
    }
    this.planet.x -= dt * (1.5 + this.wpm * 0.03);
    if (this.planet.x < -40) this.planet.x = W + 30;

    // ship spring
    const s = this.ship;
    s.hold -= dt; if (s.hold <= 0) s.ty = 0;
    const a = (LANE + s.ty - s.y) * 170 - s.vy * 15;
    s.vy += a * dt; s.y += s.vy * dt;
    if (s.roll < 1) s.roll = Math.min(1, s.roll + dt * 1.9);
    s.inv -= dt;

    if (this.mode === 'run' || this.mode === 'idle') {
      // exhaust
      for (let i = 0; i < 2; i++) this.parts.push({ x: SHIP_X - 3, y: s.y + (Math.random() * 3 - 1), vx: -40 - Math.random() * 40 - this.wpm, vy: (Math.random() - 0.5) * 8, l: 0.12 + Math.random() * 0.15, c: [10, 9, 8, 12][(Math.random() * 4) | 0] });
    }

    // attached obstacles follow the typing track
    if (this.mode === 'run' || this.mode === 'idle') {
      const base = Math.floor(this.vtrack);
      for (let k = base; k < base + 6; k++) {
        if (k < 0 || this.resolved.has(k) || this.attached.has(k)) continue;
        const h = hash(k), kind = KINDS[[0, 0, 1, 1, 2, 3, 3, 4][h % 8]];
        this.attached.set(k, { ...kind, k, yoff: ((h >>> 8) % 9) - 4, age: 0, x: W + 20, y: 0 });
      }
    }
    for (const o of this.attached.values()) {
      o.age += dt;
      o.x = SHIP_X + AHEAD + (o.k + 1 - this.vtrack) * GAP;
      o.y = LANE + o.yoff - o.h / 2 + Math.sin(o.age * 2 + o.k) * 1.5;
    }
    for (const o of this.free) {
      o.age += dt; o.x += o.vx * dt;
      if (o.fate === 'hit' && o.x <= SHIP_X + 12) {
        o.gone = true;
        this.burst(o.x + o.w / 2, o.y + o.h / 2, 18, [9, 10, 5, 6]);
        this.hitShip();
      }
      if (o.x < -20) o.gone = true;
    }
    this.free = this.free.filter((o) => !o.gone);

    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }
    this.parts = this.parts.filter((p) => p.l > 0);
    for (const t of this.texts) t.l -= dt;
    this.texts = this.texts.filter((t) => t.l > 0);
    for (const l of this.lasers) l.t -= dt;
    this.lasers = this.lasers.filter((l) => l.t > 0);
  }

  // ---- rendering ----
  draw() {
    this.dims();
    const g = this.g, V = this.vertical, CW = this.c.width, CH = this.c.height;
    let ox = 0, oy = 0;
    if (this.shake > 0) { ox = ((Math.random() * 5) | 0) - 2; oy = ((Math.random() * 5) | 0) - 2; }
    // R0 draws in canvas space; R draws in logical space (rotated in vertical layout)
    const R0 = (x, y, w, h, c) => { g.fillStyle = PAL[c]; g.fillRect((x | 0) + ox, (y | 0) + oy, w, h); };
    const R = V ? (x, y, w, h, c) => R0(y | 0, W - (x | 0) - w, h, w, c) : R0;
    const P = (x, y) => (V ? [y, W - x] : [x, y]);
    const T = (s, x, y, c, sc = 1) => drawText(R0, s, x, y, c, sc);

    R0(-4, -4, CW + 8, CH + 8, 0);
    for (const [x, y, c] of this.nebula) R(x, y, 1, 1, c);
    const pl = this.planet;
    for (const [dx, dy, c] of pl.px) R(pl.x + dx, pl.y + dy, 1, 1, c);

    const speed = 14 + this.wpm * 1.6 + (this.warp > 0 ? 220 : 0);
    for (const st of this.stars) {
      const len = Math.min(14, Math.floor((speed * [0.25, 0.55, 1][st.l]) / 40));
      R(st.x, st.y, 1 + len, 1, [1, 13, 7][st.l]);
    }

    // speed lines when typing fast
    if (this.wpm > 60 && this.mode === 'run') {
      const n = Math.min(6, (this.wpm - 60) / 15);
      for (let i = 0; i < n; i++) {
        const y = 14 + ((this.t * 97 + i * 31) % (H - 16));
        const x = W - ((this.t * 600 + i * 83) % (W + 40));
        R(x, y, 18, 1, 1);
      }
    }

    for (const o of [...this.attached.values(), ...this.free]) {
      drawSprite(R, o.spr, o.x, o.y);
      if (o.k === 'mine' && (this.t * 4 | 0) % 2) R(o.x + 3, o.y + 3, 1, 1, 7);
    }
    // danger marker on the next incoming obstacle
    if (this.mode === 'run') {
      let next = null;
      for (const o of this.attached.values()) if (!next || o.x < next.x) next = o;
      if (next && next.x < SHIP_X + AHEAD + 30 && (this.t * 6 | 0) % 2) {
        const [mx, my] = V ? P(next.x + next.w + 8, next.y + (next.h >> 1) - 1) : [next.x + (next.w >> 1) - 1, next.y - 8];
        T('!', mx, my, 8);
      }
    }

    for (const l of this.lasers) {
      R(SHIP_X + 16, l.y, l.x1 - SHIP_X - 16, 1, 8);
      R(SHIP_X + 16, l.y - 1, l.x1 - SHIP_X - 16, 1, 14);
    }
    for (const p of this.parts) R(p.x, p.y, 1, 1, p.c);

    // ship
    const s = this.ship;
    if (this.mode !== 'dead' && !(s.inv > 0 && (s.inv * 14 | 0) % 2)) {
      const bob = this.mode === 'idle' ? Math.sin(this.t * 2) * 1.5 : Math.sin(this.t * 3) * 0.6;
      const cy = s.y + bob;
      const sy = Math.cos(s.roll * Math.PI * 2);           // barrel roll = vertical squash
      const pitch = Math.max(-0.35, Math.min(0.35, s.vy * 0.004));
      const sh = SHIP.length, sw = SHIP[0].length;
      for (let r = 0; r < sh; r++) {
        const row = SHIP[r];
        const ry = (r - (sh - 1) / 2) * sy;
        for (let i = 0; i < sw; i++) {
          if (row[i] === '.') continue;
          let c = parseInt(row[i], 16);
          if (sy < 0 && c === 6) c = 13;                      // underside shading mid-roll
          R(SHIP_X + i, cy + ry + (i - sw / 2) * pitch, 1, 1, c);
        }
      }
      const fl = FLAME[(this.t * 14 | 0) % 2];
      drawSprite(R, fl, SHIP_X - fl[0].length, cy - (fl.length >> 1) + (-sw / 2) * pitch);
    }

    for (const t of this.texts) { const [tx, ty] = P(t.x, t.y); T(t.s, tx, ty - (0.8 - t.l) * 14, t.c); }

    // HUD
    ox = oy = 0;
    const hd = this.hud;
    if (Number.isFinite(hd.maxShields)) {
      for (let i = 0; i < hd.maxShields; i++) {
        if (i < hd.shields) drawSprite(R0, HEART, 4 + i * 7, 3); else R0(5 + i * 7, 4, 3, 2, 5);
      }
    } else T('ZEN', 4, 3, 11);
    const sc = String(hd.score | 0).padStart(6, '0');
    T(sc, CW - 4 - tw(sc), 3, 7);
    if (hd.combo > 1) { const cb = 'X' + hd.combo; T(cb, CW - 4 - tw(cb), 10, 10); }

    if (this.banner && (this.banner.t > 50 || (this.t * 3 | 0) % 2)) {
      const b = this.banner.s;
      const bs = tw(b, 2) > CW - 8 ? 1 : 2;
      T(b, (CW - tw(b, bs)) >> 1, V ? 40 : 18, this.banner.c ?? 10, bs);
    }
    if (this.mode === 'idle' && (this.t * 2 | 0) % 2) {
      const m = 'START TYPING TO LAUNCH';
      T(m, (CW - tw(m)) >> 1, V ? 30 : CH - 10, 6);
    }
    if (this.flash > 0) { R0(0, 0, CW, 1, 8); R0(0, CH - 1, CW, 1, 8); R0(0, 0, 1, CH, 8); R0(CW - 1, 0, 1, CH, 8); }
  }
}

const HEART = ['88.88', '88888', '.888.', '..8..'];

function drawSprite(R, rows, x, y) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    for (let i = 0; i < r.length; i++) if (r[i] !== '.') R(x + i, y + j, 1, 1, parseInt(r[i], 16));
  }
}
const tw = (s, sc = 1) => s.length * 4 * sc - sc;
function drawText(R, s, x, y, c, sc = 1) {
  for (const ch of s) {
    const f = FONT[ch] || FONT[' '];
    for (let k = 0; k < 15; k++) if (f[k] === '1') R(x + (k % 3) * sc, y + ((k / 3) | 0) * sc, sc, sc, c);
    x += 4 * sc;
  }
}

function buildPlanet() {
  const px = [];
  const r = 13;
  for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 10; x <= r + 10; x++) {
    const d = Math.hypot(x, y);
    if (d <= r) {
      const light = (x + y) / r;
      px.push([x, y, light < -0.6 ? 14 : light < 0.4 ? 2 : 1]);
    } else {
      const ry = (y - x * 0.25);
      if (Math.abs(ry) < 1 && Math.abs(x) < r + 9 && !(d < r + 1 && ry > 0)) px.push([x, y, 13]);
    }
  }
  return { x: W - 60, y: 30, px };
}

function buildNebula() {
  const out = [];
  for (let y = 12; y < H; y++) for (let x = 0; x < W; x++) {
    if (((x + y) & 7) === 0 && !(y & 1) && Math.hypot((x - 110) / 2.2, y - 62) < 22) out.push([x, y, 2]);
    if (((x + y) & 7) === 4 && !(y & 1) && Math.hypot((x - 230) / 2, y - 76) < 14) out.push([x, y, 1]);
  }
  return out;
}
