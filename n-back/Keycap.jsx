import { memo } from 'react';

const FB_TEXT = { hit: 'match!', fa: 'no match', miss: 'missed' };

/** Big clickable keycap that flashes on press and shows this stream's feedback. */
function Keycap({ k, label, fb, pressed, disabled, onPress }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      className={`nb-keycap ${fb ? `is-${fb}` : ''} ${disabled ? 'is-off' : ''}`}
      data-key={k.toLowerCase()}
      data-fb={fb ?? ''}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
    >
      <span className="nb-cap" key={pressed}>
        <b>{k}</b>
      </span>
      <span className="nb-cap-label">{label}</span>
      <span className="nb-cap-fb">{fb ? FB_TEXT[fb] : ' '}</span>
    </button>
  );
}

export default memo(Keycap);
