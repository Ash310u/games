import { GameShell, Overlay } from '../kit/index.js';
import { IS_MAC } from './keys.js';
import { PACKS } from './packs.js';
import { masteryPct } from './mastery.js';
import { TIME_MIN_ACC, useDojo } from './useDojo.js';
import Card, { Track } from './Card.jsx';
import PackPicker from './PackPicker.jsx';
import './shortcut-dojo.css';

const ACCENT = '#e879f9';

function playStats(S, boxes) {
  const answered = Object.keys(S.results).length;
  const acc = answered ? Math.round((S.clean / answered) * 100) : 100;
  const secs = (performance.now() - S.startAt) / 1000;
  return [
    { label: 'pack', value: S.pack.name, tone: 'accent' },
    { label: 'done', value: `${answered}/${S.order.length}` },
    { label: 'accuracy', value: `${acc}%`, tone: acc >= 80 ? 'good' : acc < 50 ? 'bad' : undefined },
    { label: 'time', value: `${secs.toFixed(0)}s` },
    { label: 'mastery', value: `${masteryPct(boxes, S.pack)}%` },
  ];
}

export default function ShortcutDojo({ backHref }) {
  const d = useDojo();
  const { phase, session: S, boxes } = d;
  const pack = PACKS[d.packIdx];

  const stats = phase === 'playing'
    ? playStats(S, boxes)
    : [
      { label: 'pack', value: pack.name, tone: 'accent' },
      { label: 'mastery', value: `${masteryPct(boxes, pack)}%` },
    ];

  const picker = <PackPicker packIdx={d.packIdx} boxes={boxes} bests={d.bests} onSelect={d.selectPack} />;
  const R = phase === 'over' ? S.result : null;
  const bestOf = R && d.bests[S.pack.id];

  return (
    <GameShell
      title="Shortcut Dojo"
      accent={ACCENT}
      backHref={backHref}
      stats={stats}
      onKey={d.onKey}
      className="sd-root"
      hints={phase === 'playing'
        ? [
          <>perform the shortcut</>,
          <><kbd>{S.hintKey}</kbd> reveal next key</>,
          <><kbd>Enter</kbd> show answer / skip</>,
        ]
        : [
          <><kbd>1</kbd>–<kbd>{PACKS.length}</kbd> choose pack</>,
          <><kbd>Enter</kbd> start</>,
          IS_MAC ? <>VS Code pack: <kbd>⌘</kbd> = Ctrl</> : <>Mac: Cmd counts as Ctrl in VS Code</>,
        ]}
    >
      {phase === 'playing' && S.card && (
        <div className="sd-play">
          <Track order={S.order} results={S.results} current={S.card.item.id} />
          <Card key={`${S.idx}`} card={S.card} pack={S.pack} hintKey={S.hintKey} />
        </div>
      )}

      {phase === 'ready' && (
        <Overlay
          eyebrow="muscle memory · shortcuts"
          title="Shortcut Dojo"
          bullets={[
            'An action appears. Perform its shortcut: a key sequence like dw or a combo like Ctrl+Shift+P.',
            'Miss and the answer shows: do it once to lock it in. Missed items come back later in the session.',
            <>Stuck? <kbd>?</kbd> reveals the next key, <kbd>Enter</kbd> shows the answer.</>,
            '15 items per session. Clean answers move an item up a box; mastery is saved per pack.',
          ]}
          onAction={d.start}
        >
          {picker}
        </Overlay>
      )}

      {phase === 'over' && (
        <Overlay
          eyebrow={R.newAcc || R.newTime ? 'new best!' : `${S.pack.name} · session done`}
          title={R.newAcc ? 'New best accuracy' : R.newTime ? 'New best time' : R.acc >= 80 ? 'Sharp hands' : 'Keep drilling'}
          text={R.acc < TIME_MIN_ACC ? `Best time only counts from ${TIME_MIN_ACC}% accuracy.` : undefined}
          stats={[
            { label: 'accuracy', value: `${R.acc}%`, big: true },
            { label: 'time', value: `${R.secs.toFixed(1)}s` },
            { label: 'missed', value: S.missed },
            { label: 'fastest', value: R.fastest == null ? '–' : `${R.fastest.toFixed(2)}s` },
            { label: 'mastery', value: `${R.masteryAfter}%${R.masteryAfter !== S.masteryBefore ? ` (${R.masteryAfter > S.masteryBefore ? '+' : ''}${R.masteryAfter - S.masteryBefore})` : ''}` },
            { label: 'best', value: `${bestOf.acc[0]}% · ${bestOf.time[0] == null ? '–' : `${bestOf.time[0].toFixed(1)}s`}` },
          ]}
          action="Press Enter to play again"
          onAction={d.start}
        >
          {picker}
        </Overlay>
      )}
    </GameShell>
  );
}
