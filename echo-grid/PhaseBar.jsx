/** Status line above the board: Watch… / Your turn (with progress dots) / Correct! */
export default function PhaseBar({ phase, pos, total, watchStep, grew, size }) {
  let label, tone = '';
  if (phase === 'watch') { label = grew ? `Grid grows to ${size}×${size}` : 'Watch…'; tone = 'watch'; }
  else if (phase === 'input') { label = 'Your turn'; tone = 'turn'; }
  else if (phase === 'success') { label = 'Correct!'; tone = 'good'; }
  else if (phase === 'fail') { label = 'Wrong tile'; tone = 'bad'; }
  else label = ' ';

  // During watch, dots fill as tiles are shown; during input, as you repeat them.
  const filled = phase === 'watch' ? watchStep + 1 : pos;
  const showDots = phase !== 'idle' && phase !== 'over';

  return (
    <div className={`eg-phase is-${tone}`} data-phase-label={label}>
      <div className="eg-phase-label" key={label}>{label}</div>
      {showDots && (
        <div className="eg-progress">
          <div className="eg-dots">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`eg-dot ${i < filled ? 'on' : ''} ${phase === 'fail' && i === pos ? 'miss' : ''}`} />
            ))}
          </div>
          <span className="eg-count">{phase === 'watch' ? `${total} steps` : `${pos}/${total}`}</span>
        </div>
      )}
    </div>
  );
}
