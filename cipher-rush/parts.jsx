import { WORDS_PER_ROUND } from './cipher.js';

/** Encrypted word as flip tiles, with the typed answer in slots beneath. */
export function CipherWord({ plain, keyMap, known, fresh, typed, result, active }) {
  const flipped = result !== null;
  return (
    <div className={`cr-word ${flipped ? `cr-flip cr-${result}` : ''}`}>
      {[...plain].map((ch, i) => {
        const c = keyMap[ch];
        const isKnown = known.has(c);
        const t = typed[i];
        const slotCls = flipped && t ? (t === ch ? 'right' : 'wrong') : '';
        return (
          <div className="cr-col" key={i} style={{ '--d': `${i * 60}ms` }}>
            <div className={`cr-tile ${isKnown ? 'known' : 'unknown'} ${fresh.has(c) ? 'fresh' : ''}`}>
              <div className="cr-face cr-front">
                <span className="cr-ciph">{c.toUpperCase()}</span>
                <small>{isKnown ? ch.toUpperCase() : '?'}</small>
              </div>
              <div className="cr-face cr-back">{ch.toUpperCase()}</div>
            </div>
            <div className={`cr-slot ${t ? 'filled' : ''} ${active && i === typed.length ? 'caret' : ''} ${slotCls}`}>
              {t ? t.toUpperCase() : ''}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Known cipher→plain pairs for the letters in play this round. */
export function KeyPanel({ letters, known, inv, fresh }) {
  const count = letters.filter((c) => known.has(c)).length;
  return (
    <div className="cr-key">
      <div className="cr-key-head">
        <span>decoder key</span>
        <b>{count}/{letters.length}</b>
      </div>
      <div className="cr-key-pairs">
        {letters.map((c) => {
          const k = known.has(c);
          return (
            <div key={c} className={`cr-pair ${k ? 'known' : ''} ${fresh.has(c) ? 'fresh' : ''}`}>
              <b>{c.toUpperCase()}</b>
              <i>→</i>
              <span>{k ? inv[c].toUpperCase() : '?'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Round label plus one dot per word: green cracked, red missed, ring for current. */
export function WordDots({ round, idx, log }) {
  return (
    <div className="cr-dots">
      <span className="cr-round">round {round}</span>
      {Array.from({ length: WORDS_PER_ROUND }, (_, i) => {
        const cls = i < log.length ? (log[i] ? 'ok' : 'bad') : i === idx ? 'cur' : '';
        return <i key={i} className={`cr-dot ${cls}`} />;
      })}
    </div>
  );
}
