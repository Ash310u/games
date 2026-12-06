import { memo, useEffect, useRef } from 'react';

/** Horizontal trail of word chips; each chip's last letter links to the next chip's first. */
function ChainTrail({ chain }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
  }, [chain.length]);

  return (
    <div className="wc-trail" ref={ref}>
      <div className="wc-trail-inner">
        {chain.map((item, i) => (
          <div className="wc-link" key={item.word}>
            {i > 0 && <span className="wc-joint" aria-hidden="true" />}
            <Chip word={item.word} seed={i === 0} linked={i > 0} newest={i === chain.length - 1} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Chip({ word, seed, linked, newest }) {
  const head = linked ? word[0] : '';
  const mid = word.slice(linked ? 1 : 0, -1);
  return (
    <span className={`wc-chip${seed ? ' seed' : ''}${newest ? ' newest' : ''}`}>
      {head && <b className="wc-chip-head">{head}</b>}
      {mid}
      <b className="wc-chip-tail">{word[word.length - 1]}</b>
    </span>
  );
}

export default memo(ChainTrail);
