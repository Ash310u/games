import { GROWTH, fmt } from '../engine/classify.js';

/** Paper-note bodies for each kind of evidence (footage has its own player). */

export function WitnessNote({ lines, by, shaky }) {
  return (
    <div className="ad-n-witness">
      {lines.map((l, i) => <p key={i}>“{l}”</p>)}
      <div className="ad-n-sign">— {by}</div>
      {shaky && <div className="ad-n-shaky" title="Both lines are true of the culprit, but one of them fits another suspect just as well.">witness reliability: <b>shaky</b><span>both lines are true; one fits someone else just as well</span></div>}
    </div>
  );
}

const GROWTH_WORD = { log: 'LOGARITHMIC', sqrt: 'SQUARE ROOT', n: 'LINEAR', nlogn: 'N LOG N', n2: 'QUADRATIC', exp: 'EXPONENTIAL' };
export const growthWord = (c) => GROWTH_WORD[c];

/** Op-count table with per-doubling ratios and tiny bars. */
function OpsTable({ lab }) {
  const max = Math.max(...lab.rows.map((r) => r.total));
  return (
    <table className="ad-n-ops">
      <thead><tr><th>{lab.sizeLabel === 'n' ? 'n' : lab.sizeLabel.split(' ')[0]}</th><th>ops</th><th /><th>×</th></tr></thead>
      <tbody>
        {lab.rows.map((r, i) => (
          <tr key={r.n}>
            <td>{fmt(r.n)}</td>
            <td>{fmt(r.total)}</td>
            <td className="ad-n-barcell"><i style={{ width: `${Math.max(2, (r.total / max) * 100)}%` }} /></td>
            <td>{i ? `×${(r.total / Math.max(1, lab.rows[i - 1].total)).toFixed(2)}` : ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TimingNote({ lab }) {
  const parts = lab.kinds.map(([, label]) => label).join(' + ');
  return (
    <div className="ad-n-timing">
      <div className="ad-n-sub">counted: {parts}{lab.perRun ? ` · ${lab.perRun}` : ''}</div>
      <OpsTable lab={lab} />
      <div className="ad-n-verdict">×{lab.ratio.toFixed(2)} per doubling → <b>{GROWTH_WORD[lab.cls]}</b></div>
    </div>
  );
}

export function memoryVerdict(m) {
  const sym = m.sizeLabel.startsWith('pattern') ? 'm' : 'n';
  const unit = m.sizeLabel.split(' (')[0];
  const max = m.rows[m.rows.length - 1].peak;
  let space;
  const min = m.rows[0].peak;
  if (m.space === '1') {
    space = max === 0 ? 'worked in place: no extra cells at all'
      : min === max ? `a fixed ${fmt(max)} extra cells, however many ${unit}`
        : `${fmt(min)} to ${fmt(max)} extra cells: the ${unit} barely moves it`;
  }
  else if (m.space === 'n2') space = `a table that grows with ${sym}²`;
  else {
    const s = m.fit.slope, b = Math.round(m.fit.base);
    space = Math.abs(s - 1) < 0.05 && Math.abs(b) < 40 ? (sym === 'm' ? 'a table as long as the pattern (≈ m)' : `a second array as big as the input (≈ ${sym})`)
      : `≈ ${s < 10 ? s.toFixed(s < 1 ? 2 : 1) : fmt(s)}·${sym}${b > 40 ? ` + ${fmt(b)}` : ''} extra cells`;
  }
  const d = m.rows[m.rows.length - 1].depth;
  const depth = m.depth === 'none' ? 'no recursion' : m.depth === 'log' ? `recursion ~log ${sym} deep (${d} at ${sym} = ${fmt(m.rows[m.rows.length - 1].n)})` : `recursion as deep as ${sym} (${fmt(d)})`;
  return { space, depth };
}

export function MemoryNote({ mem }) {
  const v = memoryVerdict(mem);
  return (
    <div className="ad-n-memory">
      <div className="ad-n-sub">peak extra cells & call depth</div>
      <table className="ad-n-ops">
        <thead><tr><th>{mem.sizeLabel.startsWith('pattern') ? 'm' : 'n'}</th><th>extra cells</th><th>depth</th></tr></thead>
        <tbody>{mem.rows.map((r) => <tr key={r.n}><td>{fmt(r.n)}</td><td>{fmt(r.peak)}</td><td>{fmt(r.depth)}</td></tr>)}</tbody>
      </table>
      <div className="ad-n-verdict">{v.space}<br />{v.depth}</div>
    </div>
  );
}

const tagged = (xs) => xs.map((x, i) => <span key={i} className="ad-n-tagged">{x.k}<sup>{x.tag}</sup></span>);

export function FingerprintsNote({ fps }) {
  return (
    <div className="ad-n-fps">
      {fps.map((f) => (
        <div key={f.id} className="ad-n-fp">
          <div className="ad-n-fp-head">
            <span>{f.label}</span>
            <b className={f.value === null ? 'na' : f.value ? 'yes' : 'no'}>{f.value === null ? 'N/A' : f.value ? f.yes : f.no}</b>
          </div>
          {f.demo && <div className="ad-n-fp-demo">{tagged(f.demo.input)} → {tagged(f.demo.out)}</div>}
          <div className="ad-n-fp-detail">{f.detail}</div>
        </div>
      ))}
    </div>
  );
}

/** Experiments that report a growth class (rather than a bucketed outcome). */
const isGrowth = (d) => !!d.rows && d.cls in GROWTH && d.avg == null && d.per == null && d.vs == null;

export function InterrogationNote({ runs, experiments }) {
  const last = runs[runs.length - 1];
  const exp = experiments.find((x) => x.id === last.id);
  const d = last.data;
  return (
    <div className="ad-n-interro">
      <div className="ad-n-exp">Q: {exp.label}<span>{exp.desc}</span></div>
      {d.rows ? <OpsTable lab={d} /> : (
        <table className="ad-n-ops kv"><tbody>{d.custom.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>
      )}
      <div className="ad-n-verdict">A: {isGrowth(d) ? <><b>{GROWTH_WORD[d.cls]}</b> · {d.verdict}</> : <b>{d.verdict}</b>}</div>
      {runs.length > 1 && (
        <div className="ad-n-prev">
          {runs.slice(0, -1).map((r) => <div key={r.id}>· {experiments.find((x) => x.id === r.id).label}: {r.data.cls}</div>)}
        </div>
      )}
    </div>
  );
}
