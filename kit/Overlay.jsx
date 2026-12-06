/**
 * Start / game-over card shown over the stage.
 * stats: [{ label, value, big? }]
 */
export default function Overlay({ eyebrow, title, text, bullets = [], stats = [], action = 'Press Enter to start', onAction, children }) {
  return (
    <div className="gk-overlay">
      <div className="gk-card">
        {eyebrow && <div className="gk-eyebrow">{eyebrow}</div>}
        {title && <h2 className="gk-card-title">{title}</h2>}
        {text && <p className="gk-card-text">{text}</p>}
        {stats.length > 0 && (
          <div className="gk-card-stats">
            {stats.map((s) => (
              <div key={s.label} className={s.big ? 'big' : ''}>
                <b>{s.value}</b><span>{s.label}</span>
              </div>
            ))}
          </div>
        )}
        {bullets.length > 0 && <ul className="gk-bullets">{bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
        {children}
        {action && (
          <button className="gk-action" onClick={(e) => { e.currentTarget.blur(); onAction?.(); }}>{action}</button>
        )}
      </div>
    </div>
  );
}
