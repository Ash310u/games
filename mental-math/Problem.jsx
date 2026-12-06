/** Problem text with 2^n drawn as a real superscript. */
export default function Problem({ q, className = '' }) {
  const [base, exp] = q.split('^');
  return (
    <span className={className}>
      {base}{exp !== undefined && <sup>{exp}</sup>}
    </span>
  );
}
