import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameShell, Overlay, useBest, pick, shuffle, sfx, tone } from '../kit/index.js';
import './constellation.css';

// Sky coordinates (SVG viewBox units).
const W = 1000;
const H = 560;
const MARGIN_X = 80;
const MARGIN_Y = 70;
const KEYS = 'asdfjklgheruiowq'.split('');
const START_STARS = 4;
const MAX_STARS = 14;
const LIVES = 3;
const SKIP_FROM_ROUND = 6;
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
const NAMES = [
  'The Lantern', "Orion's Kite", 'The Heron', 'The Quiet Bell', 'The Lost Compass', 'The Fox Tail',
  "Vega's Harp", 'The Paper Boat', 'The Sleeping Lynx', 'The Twin Keys', 'The Ember Crown', 'The Wanderer',
  'The Glass Whale', 'The Night Loom', 'The Long Ladder', "Lyra's Comb", 'The Kettle', 'The Moth',
  'The Silver Anchor', 'The Cartographer', 'The Little Dipper Too', 'The Owl Gate', 'The Drifting Kayak', 'The Comet Thread',
];

const starsFor = (round) => Math.min(MAX_STARS, START_STARS + round - 1);
// Memorise time shrinks gently each round, never below 60% of the base.
const memoriseMs = (round, n) => Math.round((2500 + 250 * n) * Math.max(0.6, 1 - 0.035 * (round - 1)));
const pickTone = (i) => tone(330 * Math.pow(2, PENTA[i % PENTA.length] / 12), 0.32, 'sine', 0.07, 330 * Math.pow(2, (PENTA[i % PENTA.length] + 0.4) / 12));

/** Random, well-separated star positions with distinct letter tags. */
function makeLayout(n) {
  let minDist = 150;
  const pts = [];
  let tries = 0;
  while (pts.length < n) {
    const x = MARGIN_X + Math.random() * (W - 2 * MARGIN_X - 40);
    const y = MARGIN_Y + Math.random() * (H - 2 * MARGIN_Y);
    if (pts.every((p) => Math.hypot(p.x - x, p.y - y) >= minDist)) pts.push({ x, y });
    if (++tries > 400) { tries = 0; minDist *= 0.92; pts.length = 0; }
  }
  const letters = shuffle(KEYS).slice(0, n);
  return pts.map((p, i) => ({ num: i + 1, x: p.x, y: p.y, letter: letters[i] }));
}

/** Faint twinkling background stars, generated once. */
function Sky() {
  const dots = useMemo(() => Array.from({ length: 110 }, (_, i) => ({
    id: i, x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.4,
    delay: -Math.random() * 6, dur: 2.5 + Math.random() * 4, o: 0.15 + Math.random() * 0.45,
  })), []);
  return (
    <g className="cs-sky">
      {dots.map((d) => (
        <circle key={d.id} cx={d.x} cy={d.y} r={d.r}
          style={{ '--o': d.o, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
      ))}
    </g>
  );
}

function Star({ star, phase, done, failing, onPick }) {
  const showNum = phase === 'memorise' || done;
  const showTag = (phase === 'recall' || phase === 'fail') && !done;
  return (
    <g className={`cs-star${done ? ' done' : ''}${failing ? ' blink' : ''}`}
      transform={`translate(${star.x} ${star.y})`}
      data-num={star.num} data-letter={star.letter}
      onClick={() => onPick(star.num)}>
      <circle className="cs-halo" r="26" />
      <circle className="cs-hit" r="30" />
      <circle className="cs-core" r="7" />
      <text className={`cs-num${showNum ? ' on' : ''}${phase === 'memorise' ? ' big' : ''}`} y={phase === 'memorise' ? -22 : -18}>
        {star.num}
      </text>
      <g className={`cs-tag${showTag ? ' on' : ''}`} transform="translate(18 10)">
        <rect width="28" height="24" rx="8" />
        <text x="14" y="17">{star.letter.toUpperCase()}</text>
      </g>
    </g>
  );
}

export default function Constellation({ backHref }) {
  const [phase, setPhase] = useState('idle'); // idle | memorise | recall | fail | cleared | over
  const [round, setRound] = useState(1);
  const [stars, setStars] = useState([]);
  const [progress, setProgress] = useState(0); // stars connected this attempt
  const [lives, setLives] = useState(LIVES);
  const [score, setScore] = useState(0);
  const [linked, setLinked] = useState(0); // total stars connected this run
  const [name, setName] = useState('');
  const [bonus, setBonus] = useState(0);
  const [attempt, setAttempt] = useState(0); // remounts the timer bar
  const [newBest, setNewBest] = useState(false);
  const [best, recordBest] = useBest('constellation');

  const s = useRef({});
  s.current = { phase, round, stars, progress, lives, score };
  const timer = useRef(null);
  const times = useRef({ memStart: 0, memMs: 0, recallStart: 0, skipped: 0 });

  const later = useCallback((fn, ms) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const beginRecall = useCallback(() => {
    clearTimeout(timer.current);
    const t = times.current;
    t.recallStart = performance.now();
    t.skipped = Math.max(0, 1 - (t.recallStart - t.memStart) / t.memMs); // fraction of memorise time left
    setPhase('recall');
    tone(520, 0.12, 'sine', 0.04, 260);
  }, []);

  const startRound = useCallback((r) => {
    const n = starsFor(r);
    const ms = memoriseMs(r, n);
    setRound(r);
    setStars(makeLayout(n));
    setProgress(0);
    setAttempt((a) => a + 1);
    setPhase('memorise');
    times.current = { memStart: performance.now(), memMs: ms, recallStart: 0, skipped: 0 };
    later(beginRecall, ms);
  }, [later, beginRecall]);

  const startGame = useCallback(() => {
    setLives(LIVES); setScore(0); setLinked(0); setNewBest(false);
    startRound(1);
  }, [startRound]);

  const pickStar = useCallback((num) => {
    const { phase: ph, stars: st, progress: pr, lives: lv, round: r, score: sc } = s.current;
    if (ph !== 'recall') return;
    if (num === pr + 1) {
      const np = pr + 1;
      pickTone(pr);
      setProgress(np);
      setLinked((x) => x + 1);
      let gained = 10;
      if (np === st.length) {
        // Speed bonus: up to 6 pts/star for recalling within ~0.6s per star, plus a bonus for skipping memorise early.
        const n = st.length;
        const elapsed = (performance.now() - times.current.recallStart) / 1000;
        const speed = Math.max(0, Math.round(n * 6 * (1 - elapsed / (n * 1.4))));
        const skip = Math.round(times.current.skipped * n * 4);
        const b = speed + skip;
        gained += b;
        setBonus(b);
        setName(pick(NAMES));
        setPhase('cleared');
        setTimeout(() => sfx.win(), 220);
        later(() => startRound(r + 1), 1900);
      }
      setScore(sc + gained);
      return;
    }
    // Wrong pick: show where the right star was, lose a life, then a fresh layout.
    sfx.bad();
    setPhase('fail');
    const left = lv - 1;
    setLives(left);
    if (left <= 0) {
      later(() => {
        setNewBest(recordBest(s.current.score));
        setPhase('over');
        sfx.lose();
      }, 1300);
    } else {
      later(() => startRound(r), 1300);
    }
  }, [later, startRound, recordBest]);

  const onKey = useCallback((e) => {
    const { phase: ph, round: r, stars: st } = s.current;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (ph === 'idle' || ph === 'over') startGame();
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      if (ph === 'memorise' && r >= SKIP_FROM_ROUND) beginRecall();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const k = e.key.toLowerCase();
    if (!KEYS.includes(k)) return;
    e.preventDefault();
    const star = st.find((x) => x.letter === k);
    if (star) pickStar(star.num);
    else if (ph === 'recall') sfx.tick();
  }, [startGame, beginRecall, pickStar]);

  const byNum = (n) => stars[n - 1];
  const lines = [];
  for (let i = 1; i < progress; i++) lines.push([byNum(i), byNum(i + 1)]);
  const playing = phase !== 'idle' && phase !== 'over';
  const canSkip = phase === 'memorise' && round >= SKIP_FROM_ROUND;

  const stats = [
    { label: 'round', value: phase === 'idle' ? '–' : round },
    { label: 'stars', value: playing ? `${progress}/${stars.length}` : '–' },
    { label: 'score', value: score, tone: 'accent' },
    { label: 'lives', value: '●'.repeat(Math.max(0, lives)) + '○'.repeat(LIVES - Math.max(0, lives)), tone: lives <= 1 && playing ? 'bad' : undefined },
  ];
  const hints = [
    <><kbd>letter</kbd> pick star</>,
    <>click a star</>,
    <><kbd>Space</kbd> skip memorise (round {SKIP_FROM_ROUND}+)</>,
    <><kbd>Enter</kbd> start</>,
  ];

  return (
    <GameShell title="Constellation" accent="#818cf8" backHref={backHref} stats={stats} onKey={onKey} hints={hints}>
      <div className={`cs-wrap cs-${phase}`} data-phase={phase} data-round={round}>
        <svg className="cs-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
          <defs>
            <radialGradient id="cs-halo-grad">
              <stop offset="0%" stopColor="#c7d2fe" stopOpacity=".55" />
              <stop offset="45%" stopColor="#818cf8" stopOpacity=".18" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </radialGradient>
            <filter id="cs-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <Sky />
          {playing && (
            <g key={attempt}>
              <g className="cs-lines" filter="url(#cs-glow)">
                {lines.map(([a, b]) => (
                  <line key={`${a.num}-${b.num}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} pathLength="1" />
                ))}
              </g>
              {stars.map((st) => (
                <Star key={st.num} star={st} phase={phase} done={st.num <= progress}
                  failing={phase === 'fail' && st.num === progress + 1} onPick={pickStar} />
              ))}
            </g>
          )}
        </svg>

        {playing && (
          <div className="cs-banner">
            {phase === 'memorise' && (
              <>
                <span className="cs-label">Memorise {stars.length} stars{canSkip ? <> · <kbd>Space</kbd> when ready</> : null}</span>
                <div className="cs-bar"><i key={attempt} style={{ animationDuration: `${times.current.memMs}ms` }} /></div>
              </>
            )}
            {phase === 'recall' && <span className="cs-label">Connect them in order · next <b>{progress + 1}</b></span>}
            {phase === 'fail' && <span className="cs-label bad">Wrong star · {lives > 0 ? 'new sky…' : 'out of lives'}</span>}
          </div>
        )}

        {phase === 'cleared' && (
          <div className="cs-named" key={`n${attempt}`}>
            <span>you charted</span>
            <b>{name}</b>
            {bonus > 0 && <em>+{bonus} speed bonus</em>}
          </div>
        )}

        {phase === 'idle' && (
          <Overlay
            eyebrow="spatial memory"
            title="Constellation"
            bullets={[
              'Numbered stars appear in the night sky. Remember where each number sits.',
              'The numbers fade and each star gets a letter tag.',
              'Press the letters (or click the stars) in order 1, 2, 3… to draw the constellation.',
              'A wrong star costs a life. Each cleared sky adds a star. Faster recall earns a bonus.',
            ]}
            action="Press Enter to start"
            onAction={startGame}
          />
        )}
        {phase === 'over' && (
          <Overlay
            eyebrow={newBest ? 'new best!' : 'the sky goes dark'}
            title="Game over"
            stats={[
              { label: 'score', value: score, big: true },
              { label: 'highest round', value: round },
              { label: 'stars linked', value: linked },
              { label: 'best', value: best ?? score },
            ]}
            action="Press Enter to play again"
            onAction={startGame}
          />
        )}
      </div>
    </GameShell>
  );
}
