import { useCallback, useEffect, useMemo } from 'react';
import { GameShell, Overlay, useTextInput } from '../kit/index.js';
import useNumberRecall from './useNumberRecall.js';
import { MISSES_TO_END, MODES, MODE_IDS, PRESENT } from './logic.js';
import Stage from './Stage.jsx';
import HistoryChart from './HistoryChart.jsx';
import './number-recall.css';

export default function NumberRecall({ backHref }) {
  const game = useNumberRecall();
  const { state, best, bests, history, start, finish, submit, next, setSettings } = game;
  const { phase, mode, present, span } = state;
  const modeInfo = MODES[mode];

  const input = useTextInput({
    allow: modeInfo.allow,
    maxLength: span,
    submitKeys: ['Enter'],
    onSubmit: submit,
    onChange: (v) => { if (v.length >= span) submit(v); },
  });
  const { clear, handleKey } = input;

  // Each new round starts with empty boxes.
  useEffect(() => { if (phase === 'ready') clear(); }, [phase, clear]);

  const menu = phase === 'idle' || phase === 'over';

  const onKey = useCallback((e) => {
    if (e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      if (!menu) finish();
      return;
    }
    if (menu) {
      if (e.key === 'Enter') { e.preventDefault(); start(); return; }
      const m = MODE_IDS.find((id) => MODES[id].key === e.key);
      if (m) { e.preventDefault(); setSettings({ mode: m }); return; }
      if (e.key.toLowerCase() === 'p' || e.key === 'Tab') { e.preventDefault(); setSettings({ present: present === 'all' ? 'seq' : 'all' }); }
      return;
    }
    if (phase === 'input') { if (!e.repeat || e.key === 'Backspace') handleKey(e); return; }
    if (phase === 'result' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
  }, [menu, phase, present, finish, start, setSettings, handleKey, next]);

  const modeHistory = useMemo(() => history.filter((h) => h.mode === mode), [history, mode]);

  const stats = [
    { label: 'mode', value: modeInfo.label, tone: 'accent' },
    { label: 'span', value: menu && phase === 'idle' ? '–' : span },
    { label: 'best', value: best ?? '–' },
    { label: 'streak', value: state.streak, tone: state.streak >= 3 ? 'good' : '' },
  ];

  const hints = menu
    ? [<><kbd>1</kbd>–<kbd>4</kbd> mode</>, <><kbd>P</kbd> presentation</>, <><kbd>Enter</kbd> start</>]
    : [<>type the {mode === 'bwd' ? 'items in reverse' : 'items'}</>, <><kbd>Backspace</kbd> fix</>, <><kbd>Enter</kbd> submit / continue</>, <><kbd>Shift</kbd>+<kbd>Enter</kbd> end session</>];

  return (
    <GameShell title="Number Recall" accent="#67e8f9" backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="nr-root">
      <Stage state={state} typed={input.value} />

      {phase === 'idle' && (
        <Overlay
          eyebrow="memory span"
          title="Number Recall"
          text="A string flashes up, then disappears. Type it back from memory."
          bullets={[
            'Start at 4 items. Get it right and the next one is one longer.',
            'Two misses in a row drop the span by one. Three in a row end the session.',
            <>End whenever you like with <kbd>Shift</kbd>+<kbd>Enter</kbd>. Your max span is saved per mode.</>,
          ]}
          onAction={start}
        >
          <Settings mode={mode} present={present} bests={bests} onSet={setSettings} />
          <p className="nr-tip"><b>Tip:</b> chunk it. Read <span>583 921 47</span> as three groups, not eight digits. The boxes are grouped in threes to help.</p>
        </Overlay>
      )}

      {phase === 'over' && (
        <Overlay
          eyebrow={state.newBest ? 'new best!' : state.misses >= MISSES_TO_END ? 'three misses in a row' : 'session over'}
          title={state.newBest ? `New best: span ${state.maxSpan}` : 'Session summary'}
          stats={[
            { label: 'max span', value: state.maxSpan || '–', big: true },
            { label: 'correct', value: `${state.correct}/${state.rounds}` },
            { label: 'best streak', value: state.bestStreak },
            { label: `best · ${modeInfo.label}`, value: best ?? '–' },
          ]}
          action="Press Enter to play again"
          onAction={start}
        >
          <HistoryChart history={modeHistory} label={modeInfo.name.toLowerCase()} />
          <Settings mode={mode} present={present} bests={bests} onSet={setSettings} compact />
        </Overlay>
      )}
    </GameShell>
  );
}

/** Mode + presentation pickers shown on the start and summary cards. */
function Settings({ mode, present, bests, onSet, compact = false }) {
  return (
    <div className={`nr-settings ${compact ? 'is-compact' : ''}`}>
      <div className="nr-modes" data-mode={mode}>
        {MODE_IDS.map((id) => (
          <div key={id} role="button" className={`nr-mode ${id === mode ? 'is-on' : ''}`} data-mode-id={id} onClick={() => onSet({ mode: id })}>
            <kbd>{MODES[id].key}</kbd>
            <span className="nr-mode-name">{MODES[id].label}</span>
            {!compact && <span className="nr-mode-best">best {bests[id][0] ?? '–'}</span>}
          </div>
        ))}
      </div>
      {!compact && <div className="nr-mode-hint">{MODES[mode].name}: {MODES[mode].hint}</div>}
      <div className="nr-present" data-present={present}>
        <kbd>P</kbd>
        {Object.entries(PRESENT).map(([id, p]) => (
          <span key={id} role="button" className={`nr-present-opt ${id === present ? 'is-on' : ''}`} onClick={() => onSet({ present: id })}>
            {p.label} <small>{p.note}</small>
          </span>
        ))}
      </div>
    </div>
  );
}
