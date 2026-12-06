/** The accusation box: typed name, upward suggestion list, suspects left and what accusing now pays. */
export default function Accuse({ value, sugg, sel, left, total, pays, msg, shake, onPick }) {
  return (
    <div className={`ad-accuse${shake ? ' shake' : ''}`} key={shake}>
      {sugg.length > 0 && (
        <ul className="ad-sugg">
          {sugg.map((s, i) => (
            <li key={s.id} className={`${i === sel ? 'sel' : ''}${s.out ? ' out' : ''}`} onMouseDown={(e) => { e.preventDefault(); onPick(s.id); }}>
              {s.name}{s.out && <em>struck off</em>}
            </li>
          ))}
        </ul>
      )}
      <span className="ad-accuse-label">ACCUSE ▸</span>
      <div className="ad-accuse-input">
        {value ? <span>{value}</span> : <span className="ph">type a suspect’s name…</span>}
        <i className="ad-caret" />
      </div>
      {msg && <span className={`ad-accuse-msg ${msg.tone}`}>{msg.text}</span>}
      <div className="ad-accuse-info">
        <span>suspects left <b>{left}/{total}</b></span>
        <span>accuse now <b className="pay">+{pays}</b></span>
      </div>
    </div>
  );
}
