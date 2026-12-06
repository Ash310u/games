/**
 * Wrong-answer reveal: the correct word with each position marked against
 * what was typed (red where the player got it wrong or left it out),
 * and the player's attempt underneath.
 */
export default function Reveal({ target, typed }) {
  const caseless = target === target.toLowerCase();
  const same = (a, b) => (caseless ? a?.toLowerCase() === b : a === b);
  const len = Math.max(target.length, typed.length);

  return (
    <div className="gh-reveal">
      <div className="gh-answer">
        {[...target].map((c, i) => (
          <span key={i} className={same(typed[i], c) ? 'hit' : typed[i] === undefined ? 'miss' : 'bad'}>{c}</span>
        ))}
      </div>
      <div className="gh-attempt">
        <span className="gh-attempt-label">you typed</span>
        {Array.from({ length: len }, (_, i) => {
          const c = typed[i];
          if (c === undefined) return <span key={i} className="gap">_</span>;
          return <span key={i} className={same(c, target[i]) ? 'hit' : 'bad'}>{c === ' ' ? ' ' : c}</span>;
        })}
      </div>
    </div>
  );
}
