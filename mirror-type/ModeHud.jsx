import { MODES, SEG, modeOf, segOf } from './modes.js';

/** Current mode label, segment progress dots and what comes next. */
export default function ModeHud({ st }) {
  const seg = segOf(st.wi);
  const mode = modeOf(st.wi);
  const next = MODES[modeOf((seg + 1) * SEG)];
  const pos = st.wi % SEG;
  const leftWords = SEG - pos;
  return (
    <div className="mt-hud">
      <div className="mt-mode" key={seg}>
        <span className="mt-mode-dot" />
        {MODES[mode].label}
      </div>
      <div className="mt-dots">
        {Array.from({ length: SEG }, (_, i) => (
          <i key={i} className={i < pos ? 'done' : i === pos ? 'cur' : ''} />
        ))}
      </div>
      <div className="mt-next">
        next <b>{next.label}</b> in {leftWords} word{leftWords === 1 ? '' : 's'}
      </div>
    </div>
  );
}
