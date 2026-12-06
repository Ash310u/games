import { GameShell, Overlay } from '../kit/index.js';
import { COLORS, NAMES } from './colors.js';
import { PHASES, PHASE_NEWS, ROUND } from './prompts.js';
import { useClash } from './useClash.js';
import './color-clash.css';

const DEMO = { id: 0, word: 'blue', ink: 'red', rule: 'ink', tile: null, x: 0, y: 0, rot: 0, spin: 0 };

export default function ColorClash({ backHref }) {
  const g = useClash();
  const { stats } = g;
  const answered = stats.correct + stats.wrong;
  const accuracy = answered ? Math.round((stats.correct / answered) * 100) : 100;
  const avg = stats.correct ? (stats.rtSum / stats.correct).toFixed(2) : '–';
  const playing = g.status === 'play';

  return (
    <GameShell
      title="Color Clash"
      accent="#ef4444"
      backHref={backHref}
      className="cc-root"
      onKey={g.onKey}
      stats={[
        { label: 'score', value: stats.score, tone: 'accent' },
        { label: 'streak', value: stats.streak, tone: stats.streak >= 5 ? 'good' : undefined },
        { label: 'accuracy', value: `${accuracy}%` },
        { label: 'time', value: `${g.secs}s`, tone: playing && g.secs <= 10 ? 'bad' : undefined },
      ]}
      hints={[
        <><kbd>a–z</kbd> type a colour (auto-submits)</>,
        <><kbd>Enter</kbd> / <kbd>Space</kbd> submit</>,
        <><kbd>Backspace</kbd> fix</>,
        <><kbd>Enter</kbd> start / restart</>,
      ]}
    >
      <TimerBar barRef={g.barRef} />
      {g.fx && <div key={`f${g.fx.id}`} className={`cc-flash ${g.fx.kind}`} />}
      {playing && g.phase > 0 && <PhaseToast phase={g.phase} />}

      <div className="cc-board" data-status={g.status} data-phase={g.phase}>
        <RulePill rule={(g.prompt ?? DEMO).rule} rush={g.phase >= 3 && playing} />
        <div className="cc-arena">
          {playing && g.prev && <Card key={g.prev.id} p={g.prev} out />}
          <Card key={(g.prompt ?? DEMO).id} p={g.prompt ?? DEMO} bad={g.fx?.kind === 'bad'} />
          {g.fx && <div key={`p${g.fx.id}`} className={`cc-pop ${g.fx.kind}`}>{g.fx.text}</div>}
        </div>
        <AnswerLine value={g.value} fx={g.fx} />
        <Chips value={g.value} />
      </div>

      {g.status === 'idle' && (
        <Overlay
          eyebrow="stroop focus"
          title="Color Clash"
          bullets={[
            'A colour word appears printed in a different ink. Type the INK colour.',
            'Answers submit the moment you finish typing a colour name.',
            'Fast answers score more. A miss costs 2 seconds and your streak.',
            'From 15s the rule can flip to TYPE THE WORD. Watch the pill.',
          ]}
          onAction={g.start}
        />
      )}
      {g.status === 'over' && (
        <Overlay
          eyebrow={g.newBest ? 'new best!' : 'time up'}
          title={g.newBest ? 'New personal best' : 'Round over'}
          stats={[
            { label: 'score', value: stats.score, big: true },
            { label: 'correct', value: stats.correct },
            { label: 'accuracy', value: `${accuracy}%` },
            { label: 'best streak', value: stats.bestStreak },
            { label: 'avg answer', value: avg === '–' ? avg : `${avg}s` },
            { label: 'best', value: g.best ?? 0 },
          ]}
          action="Press Enter to play again"
          onAction={g.start}
        />
      )}
    </GameShell>
  );
}

function TimerBar({ barRef }) {
  return (
    <div className="cc-timer">
      <div className="cc-timer-fill" ref={barRef} />
      {PHASES.slice(1).map((s) => (
        <i key={s} className="cc-timer-mark" style={{ left: `${((ROUND - s) / ROUND) * 100}%` }} />
      ))}
    </div>
  );
}

function RulePill({ rule, rush }) {
  const ink = rule === 'ink';
  return (
    <div className="cc-rule-row">
      <div key={rule} className={`cc-rule ${rule}`} data-rule={rule}>
        <span className="cc-rule-icon" aria-hidden>{ink ? <Drop /> : 'Aa'}</span>
        TYPE THE {ink ? 'INK' : 'WORD'}
      </div>
      {rush && <div className="cc-rush">RUSH ×2</div>}
    </div>
  );
}

function Drop() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15"><path fill="currentColor" d="M12 2.5c-.4 0-.7.2-.9.5C9 6.2 5.5 10.6 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.6 15 6.2 12.9 3c-.2-.3-.5-.5-.9-.5z" /></svg>
  );
}

function Card({ p, out = false, bad = false }) {
  const tile = p.tile ? COLORS[p.tile] : null;
  return (
    <div
      className={`cc-slot ${out ? 'out' : 'in'} ${!out && bad ? 'after-bad' : ''}`}
      style={{ '--x': `${p.x}px`, '--y': `${p.y}px`, '--r': `${p.rot}deg` }}
    >
      <div
        className={`cc-card ${tile ? 'tinted' : ''}`}
        data-word={p.word}
        data-ink={p.ink}
        data-rule={p.rule}
        data-tile={p.tile ?? ''}
        data-current={out ? undefined : 'true'}
        style={{ '--ink': COLORS[p.ink], '--tile': tile ?? undefined }}
      >
        {p.word.toUpperCase()}
      </div>
    </div>
  );
}

function AnswerLine({ value, fx }) {
  const valid = !value || NAMES.some((n) => n.startsWith(value));
  return (
    <div className="cc-answer-row">
      <div key={fx?.kind === 'bad' ? fx.id : 'steady'} className={`cc-answer ${valid ? '' : 'invalid'} ${fx?.kind === 'bad' ? 'shake' : ''}`}>
        <span className="cc-typed">{value}</span>
        <span className="cc-caret" />
        {!value && fx?.kind === 'bad' && <span key={fx.id} className="cc-missed">{fx.typed}</span>}
      </div>
    </div>
  );
}

function Chips({ value }) {
  return (
    <div className="cc-chips">
      {NAMES.map((n) => (
        <span key={n} className={`cc-chip ${value && !n.startsWith(value) ? 'dim' : ''} ${value && n.startsWith(value) ? 'match' : ''}`}>
          <i style={{ background: COLORS[n] }} />{n}
        </span>
      ))}
    </div>
  );
}

function PhaseToast({ phase }) {
  const n = PHASE_NEWS[phase];
  return (
    <div key={phase} className="cc-toast">
      <b>{n.title}</b><span>{n.text}</span>
    </div>
  );
}
