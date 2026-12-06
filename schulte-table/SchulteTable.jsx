import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell, Overlay, useBest } from '../kit/index.js';
import useSchulte from './useSchulte.js';
import Board from './Board.jsx';
import Settings from './Settings.jsx';
import Results, { BestLine } from './Results.jsx';
import { COLS, SIZES, VARIANT_IDS, cellAt, cfgKey, cfgLabel, clampSize, fmtTime, loadSettings, maxSizeFor, saveSettings } from './logic.js';
import './schulte-table.css';

const ACCENT = '#a3e635';
const NO_BUF = { col: null, row: null };

export default function SchulteTable({ backHref }) {
  const [settings, setSettings] = useState(loadSettings);
  const { state, start, select } = useSchulte(settings);
  const { phase, round, step, found, errors, hit, wrong, flashN, result } = state;
  const [buf, setBufState] = useState(NO_BUF);
  const bufRef = useRef(NO_BUF);
  const setBuf = (b) => { bufRef.current = b; setBufState(b); };
  const elapsed = useElapsed(phase === 'play', state.start);

  const changeSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      next.size = clampSize(next.size, next.variant);
      saveSettings(next);
      return next;
    });
  }, []);

  const begin = useCallback(() => { setBuf(NO_BUF); start(); }, [start]);

  const onKey = useCallback((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (phase !== 'play') {
      if (e.key === 'Enter') { e.preventDefault(); begin(); return; }
      const max = maxSizeFor(settings.variant);
      const si = SIZES.indexOf(settings.size);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const ni = Math.max(0, Math.min(SIZES.length - 1, si + (e.key === 'ArrowLeft' ? -1 : 1)));
        if (SIZES[ni] <= max) changeSettings({ size: SIZES[ni] });
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const vi = VARIANT_IDS.indexOf(settings.variant);
        const n = VARIANT_IDS.length;
        changeSettings({ variant: VARIANT_IDS[(vi + (e.key === 'ArrowUp' ? n - 1 : 1)) % n] });
      } else if (k === 'h') {
        e.preventDefault();
        changeSettings({ noHighlight: !settings.noHighlight });
      } else if (/^[3-7]$/.test(k) && Number(k) <= max) {
        e.preventDefault();
        changeSettings({ size: Number(k) });
      }
      return;
    }
    // Playing: Enter reshuffles and restarts; otherwise type a coordinate such as c3 (or 3c).
    if (e.key === 'Enter') { e.preventDefault(); begin(); return; }
    const size = round.size;
    if (e.key === 'Backspace') { e.preventDefault(); setBuf(NO_BUF); return; }
    let { col, row } = bufRef.current;
    const ci = COLS.toLowerCase().indexOf(k);
    if (k.length === 1 && ci >= 0 && ci < size) col = ci;
    else if (/^[1-9]$/.test(k) && Number(k) <= size) row = Number(k) - 1;
    else return;
    e.preventDefault();
    if (col != null && row != null) {
      setBuf(NO_BUF);
      select(cellAt(col, row + 1, size));
    } else setBuf({ col, row });
  }, [phase, settings, round.size, begin, changeSettings, select]);

  const playing = phase === 'play';
  const total = round.cells.length;
  const next = round.items[Math.min(step, total - 1)];
  const key = cfgKey(settings);
  const time = phase === 'over' ? result.time : playing ? elapsed : 0;

  const stats = [
    { label: 'time', value: fmtTime(time), tone: playing ? 'accent' : '' },
    { label: 'found', value: `${step}/${total}` },
    { label: 'errors', value: errors, tone: errors ? 'bad' : '' },
    { label: 'best', value: <BestStat key={phase === 'over' ? result.key + state.runId : key} bestKey={phase === 'over' ? result.key : key} extra={phase === 'over' ? result.time : null} /> },
  ];

  const hints = [
    <>type a coordinate like <kbd>C</kbd><kbd>3</kbd> to pick a cell</>,
    <><kbd>Backspace</kbd> clear</>,
    'or click',
    <>keep your eyes on the centre dot</>,
    <><kbd>Enter</kbd> start / restart</>,
  ];

  return (
    <GameShell title="Schulte Table" accent={ACCENT} backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="st-root">
      <div className="st-wrap">
        <NextBar item={playing || phase === 'over' ? next : round.items[0]} done={phase === 'over'} buf={buf} size={round.size} step={step} total={total} />
        <Board
          round={round}
          found={found}
          hit={hit}
          wrong={wrong}
          flashN={flashN}
          noHighlight={state.settings.noHighlight}
          phase={phase}
          col={playing ? buf.col : null}
          row={playing ? buf.row : null}
          onPress={select}
        />
      </div>

      {phase === 'idle' && (
        <Overlay
          eyebrow="peripheral vision · focus"
          title="Schulte Table"
          bullets={[
            'Find every item in order (1 → N²) as fast as you can.',
            'Keep your eyes on the centre dot and spot the numbers with your peripheral vision.',
            <>Type the cell’s coordinate to pick it, column then row (<kbd>C</kbd><kbd>3</kbd>), or click it.</>,
            'Wrong picks flash red and count as errors. Your time is the score.',
          ]}
          onAction={begin}
        >
          <Settings settings={settings} onChange={changeSettings} />
          <BestLine key={key} bestKey={key} label={cfgLabel(settings)} />
        </Overlay>
      )}
      {phase === 'over' && (
        <Results key={state.runId} result={result} settings={settings} onSettings={changeSettings} onAction={begin} />
      )}
    </GameShell>
  );
}

/** Best time for a config; `extra` folds in a just-finished run that may not be stored yet. */
function BestStat({ bestKey, extra }) {
  const [best] = useBest(`schulte-table-${bestKey}`, { lowerIsBetter: true });
  const v = extra == null ? best : best == null ? extra : Math.min(best, extra);
  return v == null ? '–' : fmtTime(v);
}

function NextBar({ item, done, buf, size, step, total }) {
  const colTxt = buf.col != null ? COLS[buf.col] : '_';
  const rowTxt = buf.row != null ? buf.row + 1 : '_';
  return (
    <div className="st-next" data-next={done ? '' : item.label} data-tone={item.tone ?? ''}>
      <div className="st-next-main">
        <span className="st-next-label">{done ? 'done' : 'next'}</span>
        <b key={done ? 'done' : item.label + step} className={`st-next-val ${item.tone ? `is-${item.tone}` : ''}`}>{done ? '✓' : item.label}</b>
      </div>
      <div className="st-progress" aria-hidden="true"><i style={{ width: `${(step / total) * 100}%` }} /></div>
      <div className={`st-buf ${buf.col != null || buf.row != null ? 'is-typing' : ''}`} data-buf={`${buf.col ?? ''},${buf.row ?? ''}`}>
        <span className="st-buf-label">cell</span>
        <b>{colTxt}{rowTxt}</b>
        <small>A–{COLS[size - 1]} · 1–{size}</small>
      </div>
    </div>
  );
}

/** Seconds since `since`, refreshed ten times a second while active. */
function useElapsed(active, since) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    setT(0);
    const id = setInterval(() => setT((performance.now() - since) / 1000), 100);
    return () => clearInterval(id);
  }, [active, since]);
  return t;
}
