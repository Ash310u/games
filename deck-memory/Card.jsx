import { memo } from 'react';
import { PIPS, SUIT_PATH, CLUB_CIRCLES, isRedSuit, rankLabel } from './cards.js';

const RED = '#d11f3b';
const BLACK = '#1b1d27';

/** One suit symbol centred on (x, y), `size` wide, optionally upside down. */
export function SuitMark({ suit, x, y, size, flip = false }) {
  const t = `translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})${flip ? ' rotate(180 50 50)' : ''}`;
  if (suit === 'C') {
    return (
      <g transform={t}>
        {CLUB_CIRCLES.map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} />)}
        <path d={SUIT_PATH.C} />
      </g>
    );
  }
  return <path transform={t} d={SUIT_PATH[suit]} />;
}

function Corner({ rank, suit, compact }) {
  if (compact) {
    return (
      <>
        <text x="22" y="118" className="dm-face-rank big">{rankLabel(rank)}</text>
        <SuitMark suit={suit} x={170} y={262} size={118} />
      </>
    );
  }
  return (
    <>
      <text x="30" y="56" textAnchor="middle" className="dm-face-rank">{rankLabel(rank)}</text>
      <SuitMark suit={suit} x={30} y={84} size={30} />
    </>
  );
}

function Centre({ rank, suit }) {
  if (rank === 'A') return <SuitMark suit={suit} x={125} y={175} size={suit === 'S' ? 128 : 112} />;
  if ('JQK'.includes(rank)) {
    return (
      <>
        <rect x="58" y="44" width="134" height="262" rx="12" className="dm-face-court" />
        <rect x="66" y="52" width="118" height="246" rx="8" fill="none" className="dm-face-court-line" />
        <SuitMark suit={suit} x={125} y={92} size={42} />
        <SuitMark suit={suit} x={125} y={258} size={42} flip />
        <text x="125" y="208" textAnchor="middle" className="dm-face-court-letter">{rank}</text>
      </>
    );
  }
  return PIPS[rank].map(([x, y], i) => <SuitMark key={i} suit={suit} x={x} y={y} size={rank === '9' || rank === 'T' ? 44 : 50} flip={y > 175} />);
}

/** The printed face of a card as SVG. `compact` drops the pips for tiny cards. */
export const CardFace = memo(function CardFace({ id, compact = false }) {
  const rank = id[0], suit = id[1];
  return (
    <svg className="dm-face" viewBox="0 0 250 350" fill={isRedSuit(suit) ? RED : BLACK} aria-label={id}>
      <Corner rank={rank} suit={suit} compact={compact} />
      {!compact && (
        <>
          <Centre rank={rank} suit={suit} />
          <g transform="rotate(180 125 175)"><Corner rank={rank} suit={suit} /></g>
        </>
      )}
    </svg>
  );
});

/**
 * A playing card that can flip. `w` is the width in px; `down` shows the patterned back.
 * Extra children (tags, badges) sit on top of the card.
 */
export function PlayingCard({ id, w = 110, down = false, compact, className = '', style, onClick, children, ...rest }) {
  const small = compact ?? w < 72;
  return (
    <div
      className={`dm-card ${down ? 'is-down' : ''} ${onClick ? 'is-click' : ''} ${className}`}
      style={{ '--w': `${w}px`, ...style }}
      onClick={onClick}
      {...rest}
    >
      <div className="dm-card-inner">
        <div className="dm-card-front">{id && <CardFace id={id} compact={small} />}</div>
        <div className="dm-card-back"><i /></div>
      </div>
      {children}
    </div>
  );
}
