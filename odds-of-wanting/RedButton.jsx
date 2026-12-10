/** The big red push button. It stays pushed in while `down` is set. */
export default function RedButton({ down, onPress }) {
  return (
    <button
      type="button" className={`odw-red${down ? ' down' : ''}`}
      onClick={(e) => { e.currentTarget.blur(); onPress(); }}
      aria-label="Roll the odds"
    >
      <span className="odw-red-wall" />
      <span className="odw-red-face">ODDS</span>
    </button>
  );
}
