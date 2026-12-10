/** One answer: the word and its share of the split. No frame, just ink on paper. */
export default function Side({ kind, value, state }) {
  return (
    <div className={`odw-side ${kind} ${state}`}>
      <div className="odw-word"><span>{kind}</span></div>
      <div className="odw-pct">{value ?? '??'}<i>%</i></div>
      <div className="odw-lean">{state === 'win' ? 'odds lean here' : state === 'tie' ? 'dead even' : ' '}</div>
    </div>
  );
}
