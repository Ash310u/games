import { useCallback, useRef, useState } from 'react';
import { GameShell, Overlay, useBest } from '../kit/index.js';
import { fmtTime } from './cards.js';
import { topConfusions } from './confusions.js';
import LearnMode from './LearnMode.jsx';
import SequenceMode from './SequenceMode.jsx';
import MissingMode from './MissingMode.jsx';
import PairsMode from './PairsMode.jsx';
import ModePicker from './ModePicker.jsx';
import './deck-memory.css';

export const MODES = [
  { id: 'learn', name: 'Learn the deck', short: 'learn', desc: '20 quick questions on suits, colours, ranks and court cards', Comp: LearnMode, lower: true, fmt: fmtTime },
  { id: 'sequence', name: 'Sequence recall', short: 'sequence', desc: 'memorise cards in order, type them back; +1 card per perfect round', Comp: SequenceMode, fmt: (v) => `${v} cards` },
  { id: 'missing', name: 'Missing card', short: 'missing', desc: 'cards flash by; name the one that never appeared', Comp: MissingMode, fmt: (v) => `${v} cards` },
  { id: 'pairs', name: 'Pairs', short: 'pairs', desc: 'concentration with a real deck: match rank + colour', Comp: PairsMode, lower: true, fmt: fmtTime },
];
const MODE_KEY = 'deck_memory_mode';

export default function DeckMemory({ backHref }) {
  const bests = [
    useBest('deck-memory-learn', { lowerIsBetter: true }),
    useBest('deck-memory-sequence'),
    useBest('deck-memory-missing'),
    useBest('deck-memory-pairs', { lowerIsBetter: true }),
  ];
  const [screen, setScreen] = useState('menu'); // menu | play | summary
  const [sel, setSel] = useState(() => Math.min(3, Math.max(0, Number(localStorage.getItem(MODE_KEY)) || 1)));
  const [session, setSession] = useState(0);
  const [summary, setSummary] = useState(null);
  const [live, setLive] = useState(null);
  const api = useRef(null);

  const mode = MODES[sel];
  const [best, recordBest] = bests[sel];

  const start = useCallback((i = sel) => {
    localStorage.setItem(MODE_KEY, String(i));
    setSel(i);
    setLive(null);
    setSession((n) => n + 1);
    setScreen('play');
  }, [sel]);

  const onEnd = useCallback((sum) => { setSummary(sum); setScreen('summary'); }, []);

  const onKey = useCallback((e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    if (screen !== 'play') {
      const n = Number(e.key);
      if (n >= 1 && n <= MODES.length) { e.preventDefault(); setSel(n - 1); return; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => (s + (e.key === 'ArrowUp' ? 3 : 1)) % 4); return; }
      if (e.key === 'Enter') { e.preventDefault(); start(); }
      return;
    }
    if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); api.current?.finish(); return; }
    api.current?.onKey(e);
  }, [screen, start]);

  const playing = screen === 'play';
  const stats = [
    { label: 'mode', value: mode.short, tone: 'accent' },
    { label: 'round', value: playing && live ? live.round : '–' },
    ...(playing && live?.extra ? live.extra : []),
    { label: 'accuracy', value: playing && live?.accuracy != null ? `${live.accuracy}%` : '–', tone: live?.accuracy >= 90 && playing ? 'good' : '' },
    { label: 'best', value: best != null ? mode.fmt(best) : '–' },
  ];

  const hints = playing ? HINTS[mode.id] : [<><kbd>1</kbd>–<kbd>4</kbd> choose mode</>, <><kbd>Enter</kbd> start</>];
  const { Comp } = mode;

  return (
    <GameShell title="Deck Memory" accent="#4ade80" backHref={backHref} stats={stats} onKey={onKey} hints={hints} className="dm-root">
      <div className="dm-felt" />
      {playing && (
        <>
          <Comp key={session} api={api} onStats={setLive} onEnd={onEnd} best={best} recordBest={recordBest} />
          <button type="button" className="dm-end" onClick={(e) => { e.currentTarget.blur(); api.current?.finish(); }}>end session <kbd>⇧ Enter</kbd></button>
        </>
      )}
      {screen === 'menu' && (
        <Overlay
          eyebrow="memory sport trainer"
          title="Deck Memory"
          text="Train your memory with a standard 52-card deck. Pure practice, no gambling."
          bullets={[
            <>Type a card as rank then suit: <kbd>Q</kbd> <kbd>D</kbd> = Q♦, <kbd>T</kbd> or <kbd>0</kbd> = 10, <kbd>⌫</kbd> cancels.</>,
            'Mistakes never end a round: you see the right card and keep going.',
          ]}
          onAction={() => start()}
        >
          <ModePicker modes={MODES} sel={sel} bests={bests.map((b) => b[0])} onPick={(i) => start(i)} />
        </Overlay>
      )}
      {screen === 'summary' && summary && (
        <Overlay eyebrow={summary.eyebrow} title={summary.title} stats={[...summary.stats, { label: 'best', value: best != null ? mode.fmt(best) : '–' }]} action="Press Enter to play again" onAction={() => start()}>
          <Confused />
          <ModePicker modes={MODES} sel={sel} bests={bests.map((b) => b[0])} onPick={(i) => start(i)} compact />
        </Overlay>
      )}
    </GameShell>
  );
}

function Confused() {
  const list = topConfusions(4);
  if (!list.length) return null;
  return (
    <div className="dm-confused">
      <div className="dm-confused-title">most confused cards</div>
      <div className="dm-confused-list">
        {list.map((c) => (
          <span key={c.a + c.b} className="dm-confused-item">
            <Lbl id={c.a} /> <i>↔</i> <Lbl id={c.b} /> <em>×{c.n}</em>
          </span>
        ))}
      </div>
    </div>
  );
}
function Lbl({ id }) {
  const red = id[1] === 'H' || id[1] === 'D';
  return <b className={red ? 'red' : ''}>{(id[0] === 'T' ? '10' : id[0]) + { S: '♠', H: '♥', D: '♦', C: '♣' }[id[1]]}</b>;
}

const END = <><kbd>Shift</kbd>+<kbd>Enter</kbd> end session</>;
const HINTS = {
  learn: [<>answer with the keys shown</>, <>cards: rank then suit</>, END],
  sequence: [<><kbd>Space</kbd> recall now / pass</>, <>rank <kbd>A</kbd> <kbd>2</kbd>–<kbd>9</kbd> <kbd>T</kbd> <kbd>J</kbd> <kbd>Q</kbd> <kbd>K</kbd> then suit <kbd>S</kbd> <kbd>H</kbd> <kbd>D</kbd> <kbd>C</kbd></>, <><kbd>Enter</kbd> next round</>, END],
  missing: [<>type the missing card</>, <><kbd>←</kbd><kbd>→</kbd> <kbd>Space</kbd> pick</>, <><kbd>Enter</kbd> next round</>, END],
  pairs: [<><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> move</>, <><kbd>Space</kbd> flip</>, 'or click a card', END],
};
