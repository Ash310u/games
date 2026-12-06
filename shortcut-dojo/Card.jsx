import { IS_MAC, strokeCaps, seqText } from './keys.js';
import { tipOf } from './packs.js';
import { MAX_BOX } from './mastery.js';
import { Answer, Stroke } from './Keycaps.jsx';

function Boxes({ box, next }) {
  const shown = next ?? box;
  return (
    <span className="sd-boxes" title={`Leitner box ${shown} of ${MAX_BOX}`}>
      {Array.from({ length: MAX_BOX }, (_, i) => (
        <i key={i} className={i < shown ? 'on' : next != null && i < box ? 'lost' : ''} />
      ))}
    </span>
  );
}

/** Row of pips, one per item in the session. */
export function Track({ order, results, current }) {
  return (
    <div className="sd-track">
      {order.map((id) => (
        <i key={id} className={`${results[id] ?? ''}${id === current ? ' cur' : ''}`} />
      ))}
    </div>
  );
}

/** The prompt: action, keys pressed so far, and feedback. */
export default function Card({ card, pack, hintKey }) {
  const { item, strokes, pressed, status, hint, pos } = card;
  const tip = tipOf(pack, item, IS_MAC);
  const asking = status === 'ask';
  const ghosts = asking ? strokes.slice(pos, hint) : [];

  return (
    <div className="sd-card" data-status={status} data-item={item.id} data-keys={strokes.map((s) => s.char ?? `${s.mod ? 'mod+' : ''}${s.ctrl ? 'ctrl+' : ''}${s.shift ? 'shift+' : ''}${s.alt ? 'alt+' : ''}${s.key}`).join(' ')}>
      <div className="sd-meta">
        <span className="sd-chip">{pack.name}</span>
        {card.attempt > 0 && <span className="sd-chip again">again</span>}
        <Boxes box={card.box} next={card.newBox} />
      </div>

      <h2 className="sd-act">{item.act}</h2>

      <div className="sd-input" aria-live="polite">
        {pressed.map((p, i) => (
          <Stroke key={i} caps={p.caps} tone={p.ok ? (status === 'ok' ? 'good' : 'ok') : 'bad'} />
        ))}
        {ghosts.map((s, i) => <Stroke key={`g${i}`} caps={strokeCaps(s)} tone="ghost" />)}
        {asking && <span className="sd-caret" />}
      </div>

      <div className="sd-feedback">
        {asking && (
          <p className="sd-ask-hint">
            {hint ? 'hint used: this one will not move up a box' : <>perform it · <kbd>{hintKey}</kbd> hint · <kbd>Enter</kbd> show answer</>}
          </p>
        )}
        {status === 'ok' && (
          <div className="sd-result good">
            <b>✓ {card.time.toFixed(2)}s</b>
            <p>{tip}</p>
          </div>
        )}
        {(status === 'miss' || status === 'drilled') && (
          <div className="sd-result bad">
            <div className="sd-answer">
              <span>answer</span>
              <span key={card.drillMiss} className={card.drillMiss ? 'sd-shake' : ''}>
                <Answer strokes={strokes} done={card.drillPos} />
              </span>
            </div>
            <p>{tip}</p>
            <p className="sd-drill">
              {status === 'drilled'
                ? '✓ locked in'
                : <>do <code>{seqText(strokes)}</code> once to continue · <kbd>Enter</kbd> skip{card.requeued ? ' · it comes back later' : ''}</>}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
