import { GameShell, Overlay } from '../kit/index.js';
import { SET_BY_ID } from './facts.js';
import { useMentalMath, SPRINT_S } from './useMentalMath.js';
import Setup from './Setup.jsx';
import Board from './Board.jsx';
import Results from './Results.jsx';
import './mental-math.css';

const ACCENT = '#f97316';

const fmtClock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function MentalMath({ backHref }) {
  const m = useMentalMath();
  const { game, prefs, result } = m;
  const set = SET_BY_ID[prefs.setId];
  const playing = game.phase === 'play' || game.phase === 'wrong';
  const sprint = prefs.format === 'sprint';
  const best = m.bests[prefs.setId][0];

  const stats = [
    { label: 'set', value: set.name },
    { label: 'score', value: game.score, tone: 'accent' },
    { label: 'streak', value: game.streak, tone: game.streak >= 10 ? 'good' : undefined },
    sprint
      ? { label: 'time left', value: playing ? `${m.secs}s` : `${SPRINT_S}s`, tone: playing && m.secs <= 10 ? 'bad' : undefined }
      : { label: 'endless', value: playing ? fmtClock(m.secs) : '∞' },
    { label: 'best', value: best ?? '–' },
  ];

  const hints = game.phase === 'idle'
    ? [
      <><kbd>1</kbd>–<kbd>7</kbd> pick a set</>,
      <><kbd>F</kbd> sprint / endless</>,
      set.tables && <><kbd>←</kbd><kbd>→</kbd> <kbd>Space</kbd> tables · <kbd>A</kbd> all</>,
      <><kbd>Enter</kbd> start</>,
    ].filter(Boolean)
    : game.phase === 'over'
      ? [<><kbd>Enter</kbd> play again</>, <><kbd>S</kbd> change set or format</>]
      : [
      <><kbd>0–9</kbd> <kbd>-</kbd> type the answer (auto-submits)</>,
      <><kbd>Enter</kbd> give up on this one</>,
      <><kbd>Backspace</kbd> fix</>,
      <><kbd>Shift</kbd>+<kbd>Enter</kbd> end session</>,
    ];

  return (
    <GameShell title="Mental Math Sprint" accent={ACCENT} backHref={backHref} stats={stats} onKey={m.onKey} hints={hints} className="mm-root">
      {game.phase !== 'idle' && game.fact && (
        <Board game={game} typed={m.input.value} barRef={m.barRef} sprint={sprint} setName={set.name} />
      )}

      {game.phase === 'idle' && (
        <Overlay
          eyebrow="no lives · just reps"
          title="Mental Math Sprint"
          bullets={[
            'Type the answer: it submits itself the moment it is right.',
            'A miss shows the right answer, then the next problem comes.',
            'Your slow and missed facts come back more often.',
          ]}
          onAction={m.start}
        >
          <Setup
            prefs={prefs}
            cursor={m.cursor}
            bests={m.bests}
            onPick={m.pickSet}
            onFormat={m.toggleFormat}
            onTable={(t, i) => { m.setCursor(i); m.toggleTable(t); }}
            onAll={m.allTables}
          />
        </Overlay>
      )}

      {game.phase === 'over' && result && (
        <Results r={result} best={best} onAction={m.start} onSetup={m.toSetup} />
      )}
    </GameShell>
  );
}
