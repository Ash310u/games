'use strict';
// ---------- screen ----------
const W = 160, H = 160, FY0 = 11, FY1 = 123;           // play field rows
const P = ['#000000','#1d2b53','#7e2553','#008751','#ab5236','#5f574f','#c2c3c7','#fff1e8',
           '#ff004d','#ffa300','#ffec27','#00e436','#29adff','#83769c','#ff77a8','#ffccaa'];
const cv = document.getElementById('c'), g = cv.getContext('2d');
let ox = 0, oy = 0;                                       // screen-shake offset
const rect = (x, y, w, h, i) => { g.fillStyle = P[i]; g.fillRect((x | 0) + ox, (y | 0) + oy, w, h); };
const px = (x, y, i) => rect(x, y, 1, 1, i);

// ---------- 3x5 pixel font ----------
const F = {A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',
F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',
K:'101101110101101',L:'100100100100111',M:'101111101101101',N:'101111111111101',O:'010101101101010',
P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',
U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',
Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110',
'4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111',
'9':'111101111001110','<':'001010100010001','>':'100010001010100','^':'010111010010010','~':'010010010111010',
'!':'010010010000010',':':'000010000010000','.':'000000000000010','+':'000010111010000','-':'000000111000000',
'/':'001001010100100','%':'101001010100101','=':'000111000111000','?':'110001010000010',' ':'000000000000000'};
function text(s, x, y, col, sc = 1) {
  let i = 0;
  for (const ch of s) {
    const f = F[ch] || F[' '], c = typeof col === 'function' ? col(i) : col;
    if (c >= 0) for (let k = 0; k < 15; k++) if (f[k] === '1') rect(x + (k % 3) * sc, y + ((k / 3) | 0) * sc, sc, sc, c);
    x += 4 * sc; i++;
  }
}
const tw = (s, sc = 1) => s.length * 4 * sc - sc;
const ctext = (s, y, col, sc = 1) => text(s, (W - tw(s, sc)) >> 1, y, col, sc);
function spr(rows, x, y) {
  for (let j = 0; j < rows.length; j++) { const r = rows[j];
    for (let i = 0; i < r.length; i++) if (r[i] !== '.') px(x + i, y + j, parseInt(r[i], 16)); }
}

// ---------- sprites (hex = palette index) ----------
const SHIP = [
'......7......',
'.....767.....',
'.....6c6.....',
'....76c67....',
'....6ccc6....',
'.8..76667..8.',
'.6.7666667.6.',
'.67666866676.',
'7666668666667',
'6656678766566',
'55.5666665.55',
'....55.55....'];
const FLAME = [['....a9.9a....','....9...9....'], ['....aa.aa....','....99.99....','....8...8....']];
const ROCK = ['..5555..','.566665.','56655665','56644665','56666465','55665665','.556665.','..5555..'];
const BIG = ['....5555....','..55666655..','.5666556665.','.5665445665.','566664466665','566666666455',
             '556656666665','566665566665','.5666666665.','.5566455665.','..55666655..','....5555....'];
const MINE = ['...a...','.a.9.a.','..999..','a99899a','..999..','.a.9.a.','...a...'];
const ENEMY = ['8.......8','88.222.88','.8822288.','..8eee8..','...282...','....8....'];
const CELL = ['.777.','7ccc7','7c1c7','7ccc7','7c1c7','7ccc7','.777.'];
const HEART = ['88.88','88888','.888.','..8..'];

// ---------- words ----------
const WORDS = `ORBIT NOVA STAR COMET VOID DUST MOON SUN RING HALO BEAM WARP JUMP DASH FLUX ION ZAP GLOW NEON PULSE
QUARK ATOM CORE HULL WING FUEL GEAR BOLT RAY ARC SKY FOG ICE FIRE ROCK IRON GOLD JADE ONYX RUBY KITE LYNX WOLF
HAWK OWL FOX BEAR YAK ZEN ECHO VEGA RIGEL DENEB LUNA TERRA MARS PLUTO TITAN ATLAS HELIX PRISM LASER RADAR SONAR
PROBE DRONE PILOT RADIO SIGNAL VECTOR GALAXY NEBULA QUASAR PULSAR COSMOS PLASMA PHOTON CRATER METEOR ROCKET
THRUST LAUNCH COCKPIT BEACON CIPHER MATRIX SHIELD HANGAR DOCK PORT BAY ZONE ZERO ALPHA BRAVO DELTA GAMMA OMEGA
SIGMA KAPPA THETA ZETA QUICK BRAVE SWIFT CALM BOLD DARK LIGHT SHADOW SPARK BLAZE STORM FROST EMBER TIDE WAVE
DRIFT GLIDE SOAR DIVE TURN SPIN FLIP ROLL VEER HOVER CRUISE SPRINT ESCAPE EVADE DODGE STRIKE RAID HUNT SEEK
FIND KEEP HOLD MOVE RUSH FLY RUN JET NET HEX KEY MAP LOG BIT BYTE CODE DATA NODE LINK GRID PIXEL VOXEL QUEST
REALM TOWER CROWN BLADE ARMOR VALOR OATH UNION YONDER YIELD YEAR YELLOW UMBRA ULTRA URBAN UPPER VIVID VENOM
VAULT WHIRL WRATH XENON XRAY ZENITH ZEBRA ZIPPER JOLT JUNO JOVIAN KNIGHT KARMA KELP OPAL OCEAN OPTIC OXYGEN
INFERNO IGNITE IMPACT INDIGO GHOST GIANT GLINT GRAVITY EAGLE EARTH EDGE ENGINE ENIGMA LUMEN LOTUS LEGEND
NIGHT NORTH NIMBUS AMBER ANVIL APEX ASTRAL CANYON CARBON CHROME CLOUD COBALT HAVEN HUNTER HARBOR`.split(/\s+/).filter(Boolean);

// ---------- audio ----------
let ac = null, sound = true;
function initAudio() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
function tone(f, d, type, vol, f2) {
  if (!ac || !sound) return;
  const t = ac.currentTime, o = ac.createOscillator(), gn = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gn); gn.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
}
const SFX = {
  tick: () => tone(880 + Math.random() * 120, 0.03, 'square', 0.015),
  err: () => tone(140, 0.12, 'sawtooth', 0.04, 90),
  move: () => tone(260, 0.12, 'triangle', 0.06, 620),
  pick: () => tone(660, 0.09, 'square', 0.03, 1100),
  hit: () => tone(220, 0.3, 'sawtooth', 0.07, 50),
  jam: () => tone(90, 0.3, 'square', 0.06, 60),
  die: () => tone(180, 0.8, 'sawtooth', 0.08, 30),
  sector: () => { tone(523, 0.1, 'square', 0.03); setTimeout(() => tone(784, 0.15, 'square', 0.03), 100); },
};

// ---------- background ----------
const NEB = [];
for (let y = FY0; y < FY1; y++) for (let x = 0; x < W; x++) {
  if (((x + y) & 7) === 0 && !(y & 1) && Math.hypot(x - 30, y - 45) < 20) NEB.push([x, y, 2]);
  if (((x + y) & 7) === 2 && !(y & 1) && Math.hypot(x - 128, y - 82) < 16) NEB.push([x, y, 1]);
}
const STARS = Array.from({ length: 45 }, (_, i) => ({ x: (i * 37) % W, y: FY0 + (i * 53) % (FY1 - FY0), s: [5, 12, 26][i % 3], c: [1, 13, 7][i % 3] }));

// ---------- game state ----------
const DX = [-1, 0, 0, 1], DY = [0, -1, 1, 0];            // left, up, down, right
const DCOL = [12, 10, 14, 9], ARROW = ['<', '^', '~', '>'];
const STEP_X = 12, STEP_Y = 10;
const MIN_X = 1, MAX_X = W - 14, MIN_Y = FY0 + 2, MAX_Y = FY1 - 15;
let best = +(localStorage.getItem('warpwords_best') || 0);
let S;

function makeState(mode) {
  const s = { mode, t: 0, score: 0, hearts: 3, err: 0, combo: 0, buf: '', sector: 1, secFlash: 0, v: 9,
    ship: { x: 73, y: 96, tx: 73, ty: 96 }, objs: [], parts: [], floats: [], spawn: 1.2, inv: 0, shake: 0,
    flash: 0, correct: 0, wrong: 0, keyTimes: [], deadT: 0, q: [[], [], [], []] };
  S = s;
  for (let k = 0; k < 3; k++) for (let d = 0; d < 4; d++) s.q[d].push(genWord(d));
  return s;
}

function genWord(d) {
  const maxL = Math.min(7, 4 + S.sector), minL = S.sector >= 4 ? 4 : 3;
  const all = S.q.flat(), other = new Set();
  S.q.forEach((q, i) => { if (i !== d) q.forEach(w => other.add(w[0])); });
  for (let tries = 0; tries < 400; tries++) {
    const w = WORDS[(Math.random() * WORDS.length) | 0];
    if (tries < 300 && (w.length < minL || w.length > maxL)) continue;
    if (all.some(a => a.startsWith(w) || w.startsWith(a))) continue;   // no word may be a prefix of another
    if (tries < 200 && other.has(w[0])) continue;                      // prefer unique first letters per direction
    return w;
  }
  return WORDS.find(w => !all.some(a => a.startsWith(w) || w.startsWith(a)));
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function target(d) {
  const sh = S.ship;
  return [clamp(sh.tx + DX[d] * STEP_X, MIN_X, MAX_X), clamp(sh.ty + DY[d] * STEP_Y, MIN_Y, MAX_Y)];
}
const blocked = d => { const [x, y] = target(d); return x === S.ship.tx && y === S.ship.ty; };

function burst(x, y, n, cols, sp = 40) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random());
    S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.3 + Math.random() * 0.5, c: cols[i % cols.length] });
  }
}
const float = (s, x, y, c) => S.floats.push({ s, x, y, c, l: 0.9 });

// ---------- input ----------
function typeChar(ch) {
  const nb = S.buf + ch;
  const cands = [0, 1, 2, 3].filter(d => S.q[d][0].startsWith(nb));
  if (!cands.length) return misfire();
  S.buf = nb; S.correct++; S.keyTimes.push(S.t); SFX.tick();
  const done = cands.find(d => S.q[d][0] === nb);
  if (done === undefined) return;
  // word complete -> move ship
  const [x, y] = target(done), sh = S.ship;
  for (let k = 0; k < 6; k++) S.parts.push({ x: sh.x + 6, y: sh.y + 6, vx: -DX[done] * (20 + k * 8), vy: -DY[done] * (20 + k * 8), l: 0.25, c: DCOL[done] });
  sh.tx = x; sh.ty = y;
  S.q[done].shift(); S.q[done].push(genWord(done));
  S.buf = ''; S.combo++; S.err = 0; SFX.move();
}
function misfire() {
  S.wrong++; S.err++; S.combo = 0; S.flash = 0.15; SFX.err();
  if (S.err >= 5) { S.err = 0; S.buf = ''; SFX.jam(); hurt('JAM!', true); }
}
function hurt(label, force) {
  if (S.inv > 0 && !force) return;
  S.hearts--; S.inv = 1.5; S.shake = 0.3; S.combo = 0;
  float(label, S.ship.x, S.ship.y - 6, 8); SFX.hit();
  if (S.hearts <= 0) die();
}
function die() {
  S.mode = 'dead'; S.deadT = 1.6; S.buf = '';
  burst(S.ship.x + 6, S.ship.y + 6, 50, [7, 10, 9, 8, 5], 55); SFX.die();
}

function onKey(e) {
  if (e.key === '0') { sound = !sound; return; }
  if (e.key === 'Enter') {
    e.preventDefault(); initAudio();
    if (S.mode === 'title' || S.mode === 'over') { makeState('play'); }
    else if (S.mode === 'play') S.mode = 'pause';
    else if (S.mode === 'pause') S.mode = 'play';
    return;
  }
  if (S.mode !== 'play') return;
  if (e.key === 'Backspace') { e.preventDefault(); S.buf = S.buf.slice(0, -1); return; }
  if (e.key === 'Escape') { S.buf = ''; return; }
  if (e.key === ' ') { e.preventDefault(); return; }
  if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
  const ch = e.key.toUpperCase();
  if (ch >= 'A' && ch <= 'Z') typeChar(ch);
}
addEventListener('keydown', onKey);
addEventListener('blur', () => { if (S.mode === 'play') S.mode = 'pause'; });
cv.addEventListener('pointerdown', () => cv.focus());

// ---------- update ----------
function spawnObj() {
  const r = Math.random(), v = S.v * (0.8 + Math.random() * 0.4);
  let o;
  if (r < 0.12) o = { k: 'cell', w: 5, h: 7 };
  else if (r < 0.15 && S.hearts < 4) o = { k: 'heart', w: 5, h: 4 };
  else if (r < 0.27 && S.sector >= 2) o = { k: 'enemy', w: 9, h: 6, cool: 1 + Math.random() * 2, ph: Math.random() * 6 };
  else if (r < 0.38) o = { k: 'mine', w: 7, h: 7 };
  else if (r < 0.55) o = { k: 'big', w: 12, h: 12 };
  else o = { k: 'rock', w: 8, h: 8 };
  o.x = o.bx = Math.random() * (W - o.w); o.y = FY0 - o.h; o.vy = o.k === 'enemy' ? v * 0.55 : v; o.age = 0;
  S.objs.push(o);
}

function update(dt) {
  const scroll = S.mode === 'play' ? 0.6 + S.v / 18 : 0.6;
  for (const s of STARS) { s.y += s.s * dt * scroll; if (s.y >= FY1) { s.y = FY0; s.x = (s.x + 71) % W; } }
  for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }
  S.parts = S.parts.filter(p => p.l > 0);
  for (const f of S.floats) { f.y -= 12 * dt; f.l -= dt; }
  S.floats = S.floats.filter(f => f.l > 0);
  if (S.mode === 'dead') { S.deadT -= dt; moveObjs(dt); if (S.deadT <= 0) gameOver(); return; }
  if (S.mode !== 'play') return;

  S.t += dt;
  const sec = 1 + Math.floor(S.t / 30);
  if (sec > S.sector) { S.sector = sec; S.secFlash = 2; SFX.sector(); }
  S.secFlash -= dt; S.inv -= dt; S.shake -= dt; S.flash -= dt;
  S.v = Math.min(34, 9 + S.t * 0.2);
  S.score += dt * (2 + S.v * 0.3) * (1 + Math.min(S.combo, 20) * 0.05);
  S.keyTimes = S.keyTimes.filter(t => t > S.t - 15);

  const sh = S.ship, k = Math.min(1, dt * 16);
  sh.x += (sh.tx - sh.x) * k; sh.y += (sh.ty - sh.y) * k;
  if (Math.random() < 0.8) {
    const ex = sh.x + (Math.random() < 0.5 ? 4.5 : 8.5);
    S.parts.push({ x: ex, y: sh.y + 14, vx: 0, vy: 25 + Math.random() * 20, l: 0.15 + Math.random() * 0.2, c: [10, 9, 8][(Math.random() * 3) | 0] });
  }

  S.spawn -= dt;
  if (S.spawn <= 0) { S.spawn = Math.max(0.4, 1.3 - S.t * 0.012) * (0.7 + Math.random() * 0.6); spawnObj(); }
  moveObjs(dt);

  const bx = sh.x + 2, by = sh.y + 1;
  for (const o of S.objs) {
    if (o.dead || !(bx < o.x + o.w && bx + 9 > o.x && by < o.y + o.h && by + 10 > o.y)) continue;
    if (o.k === 'cell') {
      o.dead = 1; const pts = (50 * (1 + Math.min(S.combo, 20) / 10)) | 0;
      S.score += pts; float('+' + pts, o.x - 4, o.y, 12); burst(o.x + 2, o.y + 3, 8, [12, 7]); SFX.pick();
    } else if (o.k === 'heart') {
      o.dead = 1; S.hearts = Math.min(4, S.hearts + 1); float('+1', o.x, o.y, 8); burst(o.x + 2, o.y + 2, 8, [8, 14]); SFX.pick();
    } else if (S.inv <= 0) {
      o.dead = 1; burst(o.x + o.w / 2, o.y + o.h / 2, 14, [9, 10, 8, 5]); hurt('HIT');
      if (S.mode !== 'play') return;
    }
  }
  S.objs = S.objs.filter(o => !o.dead);
}

function moveObjs(dt) {
  const add = [];
  for (const o of S.objs) {
    o.age += dt; o.y += o.vy * dt;
    if (o.k === 'enemy') {
      o.x = clamp(o.bx + Math.sin(o.age * 2 + o.ph) * 16, 0, W - o.w);
      o.cool -= dt;
      if (o.cool <= 0 && o.y > FY0 && o.y < FY1 - 30) { o.cool = 2.5 + Math.random() * 2; add.push({ k: 'bolt', x: o.x + 4, y: o.y + 6, w: 1, h: 3, vy: 48, age: 0 }); }
    }
  }
  S.objs.push(...add);
  S.objs = S.objs.filter(o => o.y < FY1 + 4);
}

function gameOver() {
  S.mode = 'over';
  if (S.score > best) { best = S.score | 0; localStorage.setItem('warpwords_best', best); S.newBest = true; }
}
function wpm() { const win = Math.min(15, S.t); return win < 1 ? 0 : Math.round(S.keyTimes.length / 5 / (win / 60)); }
const avgWpm = () => S.t < 1 ? 0 : Math.round(S.correct / 5 / (S.t / 60));
const acc = () => S.correct + S.wrong ? Math.round(100 * S.correct / (S.correct + S.wrong)) : 100;

// ---------- draw ----------
function draw() {
  ox = oy = 0; rect(0, 0, W, H, 0);
  if (S.shake > 0) { ox = ((Math.random() * 5) | 0) - 2; oy = ((Math.random() * 5) | 0) - 2; }
  for (const n of NEB) px(n[0], n[1], n[2]);
  for (const s of STARS) { px(s.x, s.y, s.c); if (s.s > 20) px(s.x, s.y - 1, 1); }

  for (const o of S.objs) {
    if (o.k === 'rock') spr(ROCK, o.x, o.y);
    else if (o.k === 'big') spr(BIG, o.x, o.y);
    else if (o.k === 'mine') { spr(MINE, o.x, o.y); if ((o.age * 4 | 0) % 2) px(o.x + 3, o.y + 3, 7); }
    else if (o.k === 'enemy') spr(ENEMY, o.x, o.y);
    else if (o.k === 'bolt') { rect(o.x, o.y, 1, 3, 8); px(o.x, o.y + 2, 10); }
    else if (o.k === 'cell') { spr(CELL, o.x, o.y); if ((o.age * 3 | 0) % 2) px(o.x + 5, o.y - 1, 7); }
    else if (o.k === 'heart') spr(HEART, o.x, o.y);
  }
  for (const p of S.parts) px(p.x, p.y, p.c);

  const sh = S.ship, sx = Math.round(sh.x), sy = Math.round(sh.y), t = performance.now() / 1000;
  if (S.mode !== 'dead' && S.mode !== 'over' && !(S.inv > 0 && (S.inv * 12 | 0) % 2)) {
    spr(SHIP, sx, sy); spr(FLAME[(t * 12 | 0) % 2], sx, sy + 12);
  }
  // next-letter hints around the ship
  if (S.mode === 'play') {
    const pos = [[sx - 6, sy + 4], [sx + 5, sy - 8], [sx + 5, sy + 17], [sx + 15, sy + 4]];
    for (let d = 0; d < 4; d++) {
      const w = S.q[d][0];
      if (!w.startsWith(S.buf) || blocked(d)) continue;
      const hx = clamp(pos[d][0], 1, W - 4), hy = clamp(pos[d][1], FY0 + 2, FY1 - 6);
      rect(hx - 1, hy - 1, 5, 7, 0);
      text(w[S.buf.length], hx, hy, S.buf ? 11 : DCOL[d]);
    }
  }
  for (const f of S.floats) text(f.s, f.x, f.y, f.c);
  if (S.flash > 0) { rect(0, FY0, W, 1, 8); rect(0, FY1 - 1, W, 1, 8); rect(0, FY0, 1, FY1 - FY0, 8); rect(W - 1, FY0, 1, FY1 - FY0, 8); }
  ox = oy = 0;

  // HUD
  rect(0, 0, W, 10, 1); rect(0, 10, W, 1, 12);
  text(String(S.score | 0).padStart(6, '0'), 2, 2, 7);
  for (let i = 0; i < 4; i++) i < S.hearts ? spr(HEART, 30 + i * 6, 3) : rect(31 + i * 6, 4, 3, 2, 5);
  text('SEC' + S.sector, 58, 2, 13);
  const ws = String(wpm());
  text('WPM', W - 2 - tw(ws) - 4 - tw('WPM'), 2, 13); text(ws, W - 2 - tw(ws), 2, 10);

  // console: four direction columns, three words each
  rect(0, FY1 + 1, W, H - FY1 - 1, 1); rect(0, FY1 + 1, W, 1, 12); rect(2, FY1 + 3, W - 4, H - FY1 - 5, 0);
  for (let d = 0; d < 4; d++) {
    const x = 4 + d * 39, q = S.q[d], blk = S.mode === 'play' && blocked(d);
    if (d) rect(x - 3, FY1 + 5, 1, 22, 1);
    const live = q[0].startsWith(S.buf);
    text(ARROW[d], x, FY1 + 5, blk ? 5 : DCOL[d]);
    text(q[0], x + 5, FY1 + 5, i => blk ? 5 : (S.buf && live && i < S.buf.length) ? 11 : (S.buf && !live) ? 13 : 7);
    text(q[1], x + 5, FY1 + 12, 6);
    text(q[2], x + 5, FY1 + 19, 5);
  }
  rect(4, FY1 + 26, W - 8, 1, 1);
  text('ERR', 4, FY1 + 29, 13);
  for (let k = 0; k < 5; k++) rect(18 + k * 4, FY1 + 30, 3, 3, k < S.err ? 8 : 5);
  const bufTxt = '>' + S.buf;
  const bx = (W - tw(bufTxt)) >> 1;
  text(bufTxt, bx, FY1 + 29, S.flash > 0 ? 8 : 11);
  if (S.mode === 'play' && (t * 3 | 0) % 2) rect(bx + tw(bufTxt) + 1, FY1 + 29, 1, 5, 11);
  const cb = 'X' + S.combo;
  text(cb, W - 4 - tw(cb), FY1 + 29, S.combo ? 10 : 5);

  // overlays
  const blink = (t * 2 | 0) % 2;
  if (S.mode === 'play' && S.secFlash > 0 && blink) ctext('SECTOR ' + S.sector, 40, 10, 2);
  if (S.mode === 'title') {
    panel();
    ctext('WARP', 17, 12, 2); ctext('WORDS', 30, 10, 2);
    ctext('TYPE A WORD TO FLY THAT WAY', 46, 7);
    ctext('< LEFT ^ UP ~ DOWN > RIGHT', 54, 6);
    ctext('DODGE ROCKS - GRAB CELLS', 62, 6);
    ctext('5 TYPOS = HULL DAMAGE', 70, 8);
    if (blink) ctext('PRESS ENTER', 80, 10);
    ctext('ENTER PAUSE  0 SOUND ' + (sound ? 'ON' : 'OFF'), 90, 5);
  } else if (S.mode === 'pause') {
    panel(); ctext('PAUSED', 45, 7, 2); ctext('ENTER TO RESUME', 64, 6);
  } else if (S.mode === 'over') {
    panel();
    ctext('SHIP LOST', 20, 8, 2);
    ctext('SCORE ' + (S.score | 0), 40, 7);
    ctext((S.newBest ? 'NEW BEST ' : 'BEST ') + best, 48, S.newBest ? 10 : 6);
    ctext('WPM ' + avgWpm() + '  ACC ' + acc() + '%', 58, 12);
    ctext('SECTOR ' + S.sector, 66, 13);
    if (blink) ctext('ENTER TO RETRY', 82, 10);
  }
}
function panel() { rect(10, 14, W - 20, 84, 1); rect(11, 15, W - 22, 82, 0); }

// ---------- loop ----------
makeState('title');
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw(); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__game = { get S() { return S; }, update, draw, typeChar, makeState };
