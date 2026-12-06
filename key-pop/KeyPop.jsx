import { memo } from 'react';
import { GameShell, Overlay } from '../kit/index.js';
import { useKeyPop, LIVES } from './useKeyPop.js';
import './key-pop.css';

const ACCENT = '#f43f5e';

/** One keycap with its approach ring. The ring's scale is driven per frame by the engine. */
const Target = memo(function Target({ id, letter, x, y, state, hitsLeft, double, grade, register }) {
  return (
    <div
      className="kp-target"
      ref={(el) => register(id, el)}
      style={{ left: x, top: y }}
      data-letter={letter}
      data-state={state}
      data-hits={hitsLeft}
      data-double={double || undefined}
      data-grade={grade}
    >
      <div className="kp-ring" />
      <div className="kp-cap">
        <span>{letter.toUpperCase()}</span>
        {double && state === 'live' && <i className="kp-badge">×{hitsLeft}</i>}
      </div>
      {state === 'miss' && (
        <svg className="kp-crack" viewBox="0 0 72 72" aria-hidden="true">
          <path d="M14 8 L30 30 L22 40 L40 52 L34 66 M30 30 L48 24 L58 12 M40 52 L58 56" />
        </svg>
      )}
    </div>
  );
});

function Effect({ fx }) {
  if (fx.kind === 'burst') {
    return (
      <div className="kp-burst" style={{ left: fx.x, top: fx.y }}>
        {fx.sparks.map((s, i) => (
          <i key={i} style={{ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, width: s.s, height: s.s }} />
        ))}
      </div>
    );
  }
  return (
    <div className={`kp-label kp-${fx.grade.toLowerCase()}`} style={{ left: fx.x, top: fx.y - 58 }}>
      <b>{fx.text}</b>
      {fx.pts ? <span>+{fx.pts}</span> : null}
    </div>
  );
}

const hearts = (n) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, LIVES - n));

export default function KeyPop({ backHref }) {
  const kp = useKeyPop();
  const { phase, hud, best, newBest, misfire } = kp;

  const stats = [
    { label: 'score', value: hud.score.toLocaleString(), tone: 'accent' },
    { label: 'combo', value: hud.mult > 1 ? `${hud.combo} · ×${hud.mult}` : hud.combo },
    { label: 'accuracy', value: `${hud.acc}%`, tone: hud.acc >= 90 ? 'good' : hud.acc < 70 ? 'bad' : undefined },
    { label: 'lives', value: hearts(hud.lives), tone: hud.lives <= 2 ? 'bad' : undefined },
  ];

  return (
    <GameShell
      title="Key Pop"
      accent={ACCENT}
      backHref={backHref}
      stats={stats}
      onKey={kp.onKey}
      className="kp-root"
      hints={[
        <><kbd>A</kbd>–<kbd>Z</kbd> pop the matching key</>,
        <>press as the ring closes for <b className="kp-hint-perfect">PERFECT</b></>,
        <><kbd>Enter</kbd> start / restart</>,
      ]}
    >
      <div className="kp-field" ref={kp.field} data-phase={phase}>
        {phase === 'playing' && hud.mult > 1 && (
          <div className="kp-mult" key={`m${hud.mult}`}>×{hud.mult}</div>
        )}
        {misfire && phase === 'playing' && (
          <div className="kp-misfire" key={`f${misfire.n}`}>
            <span>misfire</span><kbd>{misfire.letter.toUpperCase()}</kbd>
          </div>
        )}
        {kp.targets.map((t) => (
          <Target
            key={t.id} id={t.id} letter={t.letter} x={t.x} y={t.y} state={t.state}
            hitsLeft={t.hitsLeft} double={t.double} grade={t.grade} register={kp.register}
          />
        ))}
        {kp.fx.map((f) => <Effect key={f.id} fx={f} />)}
      </div>

      {phase === 'ready' && (
        <Overlay
          eyebrow="reflex · timing"
          title="Key Pop"
          bullets={[
            'Keycaps pop up around the stage, each with a ring closing in on it.',
            'Press that letter before the ring closes. Later is better: hit it in the last moment for PERFECT.',
            'Chain hits to grow your multiplier. Pressing a letter that is not on screen breaks it.',
            'Double keys (×2) need two presses. Five missed rings and it is over.',
          ]}
          stats={best != null ? [{ label: 'best', value: best.toLocaleString() }] : []}
          onAction={kp.start}
        />
      )}

      {phase === 'over' && (
        <Overlay
          eyebrow={newBest ? 'new best!' : 'game over'}
          title={newBest ? 'New best score' : 'Out of lives'}
          stats={[
            { label: 'score', value: hud.score.toLocaleString(), big: true },
            { label: 'max combo', value: hud.maxCombo },
            { label: 'accuracy', value: `${hud.acc}%` },
            { label: 'perfects', value: hud.perfects },
            { label: 'best', value: (best ?? hud.score).toLocaleString() },
          ]}
          action="Press Enter to play again"
          onAction={kp.start}
        />
      )}
    </GameShell>
  );
}
