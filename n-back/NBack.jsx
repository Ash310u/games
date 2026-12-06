import { useCallback } from 'react';
import { GameShell, Overlay } from '../kit/index.js';
import useNBack from './useNBack.js';
import Board from './Board.jsx';
import Keycap from './Keycap.jsx';
import StartPanel from './StartPanel.jsx';
import BlockResults from './BlockResults.jsx';
import NChart from './NChart.jsx';
import './n-back.css';

const pct = (x) => `${Math.round(x * 100)}%`;

export default function NBack({ backHref }) {
  const { state, history, best, start, continueSession, endSession, toSettings, configure, press } = useNBack();
  const { phase, n, startN, mode, block, trials, idx, showing, fb, pressed, marks, tally, result, session } = state;
  const dual = mode === 'dual';
  const trial = trials[idx];

  const onKey = useCallback((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (phase === 'idle') {
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      else if (/^[1-4]$/.test(k)) { e.preventDefault(); configure({ startN: Number(k) }); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        configure({ startN: Math.min(4, Math.max(1, startN + (e.key === 'ArrowLeft' ? -1 : 1))) });
      } else if (k === 'm' || e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); configure({ mode: dual ? 'single' : 'dual' }); }
      return;
    }
    if (phase === 'ready' || phase === 'play') {
      if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); endSession(); return; }
      if (e.repeat) return;
      if (k === 'a') { e.preventDefault(); press('pos'); }
      else if (k === 'l') { e.preventDefault(); press('letter'); }
      return;
    }
    if (phase === 'block' && e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) endSession(); else continueSession();
      return;
    }
    if (phase === 'over') {
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      else if (k === 's') { e.preventDefault(); toSettings(); }
    }
  }, [phase, startN, dual, start, configure, endSession, press, continueSession, toSettings]);

  const onPos = useCallback(() => press('pos'), [press]);
  const onLetter = useCallback(() => press('letter'), [press]);

  const inBlock = phase === 'ready' || phase === 'play';
  const answered = tally.good + tally.bad;
  const stats = [
    { label: 'n', value: `${phase === 'idle' ? startN : n}-back`, tone: 'accent' },
    { label: 'block', value: block || '–' },
    { label: 'trial', value: inBlock && trials.length ? `${Math.max(0, idx + 1)}/${trials.length}` : '–' },
    { label: 'accuracy', value: inBlock && answered ? pct(tally.good / answered) : '–', tone: inBlock && answered ? (tally.good / answered >= 0.8 ? 'good' : tally.good / answered < 0.5 ? 'bad' : '') : '' },
    { label: 'best', value: best ? `${best}-back` : '–' },
  ];

  let hints;
  if (phase === 'idle') hints = [<><kbd>1</kbd>–<kbd>4</kbd> start N</>, <><kbd>M</kbd> single / dual</>, <><kbd>Enter</kbd> start</>];
  else if (phase === 'over') hints = [<><kbd>Enter</kbd> play again</>, <><kbd>S</kbd> settings</>];
  else if (phase === 'block') hints = [<><kbd>Enter</kbd> next block</>, <><kbd>Shift</kbd>+<kbd>Enter</kbd> end session</>];
  else hints = [<><kbd>A</kbd> position match</>, dual && <><kbd>L</kbd> letter match</>, 'or click the keys', <><kbd>Shift</kbd>+<kbd>Enter</kbd> end session</>].filter(Boolean);

  const peak = session.length ? Math.max(...session.map((b) => b.n)) : null;
  const avg = session.length ? session.reduce((a, b) => a + b.accuracy, 0) / session.length : null;

  let label = `${n}-back`;
  if (phase === 'ready') label = `Get ready · ${n}-back`;

  return (
    <GameShell title="N-Back" accent="#a78bfa" backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="nb-root">
      <div className={`nb-wrap is-${phase}`} data-phase={phase} data-n={n} data-mode={mode}>
        <div className="nb-top">
          <div className="nb-label" key={phase === 'ready' ? `r${block}` : 'p'}>
            {label}
            <span className="nb-mode">{dual ? 'dual' : 'single'} · block {block || 1}</span>
          </div>
          <div className="nb-dots" style={{ '--count': trials.length || 22 }}>
            {(trials.length ? trials : Array.from({ length: 22 })).map((_, i) => (
              <i key={i} className={[marks[i], i === idx && 'is-now', i < n && 'is-warmup'].filter(Boolean).join(' ')} />
            ))}
          </div>
        </div>
        <div className="nb-play">
          <Keycap k="A" label="position" fb={fb.pos} pressed={pressed.pos} onPress={onPos} />
          <Board cell={trial?.pos ?? -1} letter={dual ? trial?.letter : null} showing={showing} fb={fb.pos} phase={phase} trial={idx} />
          <Keycap k="L" label="letter" fb={fb.letter} pressed={pressed.letter} disabled={!dual} onPress={onLetter} />
        </div>
      </div>

      {phase === 'idle' && (
        <div className="nb-overlay-wide">
          <Overlay
            eyebrow="working memory"
            title="N-Back"
            text="Remember the recent past while it keeps moving. Spot when now matches N steps ago."
            onAction={start}
          >
            <StartPanel startN={startN} mode={mode} best={best} history={history} onConfigure={configure} />
          </Overlay>
        </div>
      )}
      {phase === 'block' && result && (
        <div className="nb-overlay-wide is-mid">
          <Overlay
            eyebrow={`block ${block} · ${result.n}-back${state.newBest && result.next >= result.n ? ' · new best!' : ''}`}
            title={result.next > result.n ? `Level up → ${result.next}-back` : result.next < result.n ? `Easing to ${result.next}-back` : `Staying at ${result.n}-back`}
            stats={[
              { label: 'accuracy', value: pct(result.accuracy), big: true },
              { label: 'next N', value: `${result.next}-back` },
              { label: 'best', value: best ? `${best}-back` : '–' },
            ]}
            action="Press Enter to continue"
            onAction={continueSession}
          >
            <BlockResults result={result} history={history} onEnd={endSession} />
          </Overlay>
        </div>
      )}
      {phase === 'over' && (
        <div className="nb-overlay-wide is-mid">
          <Overlay
            eyebrow={state.newBest ? 'new best!' : 'session over'}
            title={peak ? `Peak: ${peak}-back` : 'Session ended'}
            text={session.length ? null : 'No full block played this time.'}
            stats={[
              { label: 'peak N played', value: peak ?? '–', big: true },
              { label: 'blocks', value: session.length },
              { label: 'avg accuracy', value: avg === null ? '–' : pct(avg) },
              { label: `best held (${mode})`, value: best ? `${best}-back` : '–' },
            ]}
            action="Press Enter to play again"
            onAction={start}
          >
            <div className="nb-results">
              <NChart entries={history} />
              <button type="button" tabIndex={-1} className="nb-secondary" onMouseDown={(e) => e.preventDefault()} onClick={toSettings}>
                Change settings <kbd>S</kbd>
              </button>
            </div>
          </Overlay>
        </div>
      )}
    </GameShell>
  );
}
