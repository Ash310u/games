/** "focus: p y z" pill shown above the tape. */
export default function FocusBadge({ focus = [], calibrating, bigrams = [] }) {
  if (calibrating) {
    return (
      <div className="wk-focus">
        <span className="wk-focus-label">calibrating</span>
        <span className="wk-focus-note">a mixed drill to measure every key</span>
      </div>
    );
  }
  return (
    <div className="wk-focus">
      <span className="wk-focus-label">focus</span>
      {focus.map((c) => <span key={c} className="wk-cap">{c}</span>)}
      {bigrams.length > 0 && (
        <>
          <span className="wk-focus-label wk-focus-pairs">pairs</span>
          {bigrams.slice(0, 3).map((g) => <span key={g} className="wk-cap wk-cap-pair">{g}</span>)}
        </>
      )}
    </div>
  );
}
