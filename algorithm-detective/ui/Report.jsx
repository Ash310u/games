import { ALGOS } from '../algos/registry.js';
import { FACTS } from '../algos/facts.js';
import { SPACE, DEPTH } from '../engine/classify.js';
import { DOMAINS, allExperiments, contradictions } from '../evidence/index.js';
import { KINDS, KIND_LABEL, suspectName } from '../logic.js';
import { growthWord, memoryVerdict } from './Notes.jsx';

const FP_NAMES = {
  stable: 'stable', recursive: 'recursive', adaptive: 'adaptive', comparison: 'compares keys',
  needsSorted: 'needs sorted data', sequential: 'walks slot by slot', valueGuided: 'aims by value',
  hashing: 'hashing', twoEnds: 'starts at both ends', rereads: 're-reads items',
  weights: 'uses weights', heap: 'priority queue', sortsEdges: 'sorts edges', layered: 'layer by layer',
  optimal: 'always optimal', reuse: 'reuses items', table: 'fills a table',
  minimizes: 'takes minimums', upLeft: 'looks up & left', equalOnly: 'equal lengths only',
  backtracks: 'backs up in the text', rightToLeft: 'right to left', preprocess: 'studies the pattern',
  stalest: 'evicts the stalest', scanResistant: 'scan-resistant', belady: "Belady's anomaly",
  lifo: 'LIFO', fifo: 'FIFO', byValue: 'by value',
};
const names = (def, ids) => ids.map((id) => suspectName(def, id)).join(', ');

function fpSummary(facts) {
  return Object.entries(facts).filter(([k, v]) => k.startsWith('fp:') && v !== null)
    .map(([k, v]) => `${v ? '' : 'not '}${FP_NAMES[k.slice(3)] ?? k.slice(3)}`).join(' · ');
}

/** What each clue said (or would have said), and whom it ruled out. */
function clueRows(cs, struck, experiments) {
  const F = FACTS[cs.culprit];
  const ruledBy = (pred) => cs.def.suspects.filter((s) => struck[s] && pred(struck[s]));
  return KINDS.map((k, i) => {
    const e = cs.opened[k];
    let said, would, out = [];
    if (k === 'witness') {
      said = cs.herring ? cs.witness.map((l) => `“${l}”`).join(' ') : `“${cs.witness[0]}”`;
      would = cs.herring ? `${cs.witness.map((l) => `“${l}”`).join(' ')} (one of them a red herring)` : `“${ALGOS[cs.culprit].witness[0]}”`;
    }
    if (k === 'footage') { said = 'the replay showed the method step by step'; would = 'the method itself, step by step'; }
    if (k === 'timing') {
      // look-alike cases may time a particular input shape; say which
      const shape = cs.def.timing && cs.def.timing !== 'random' ? cs.def.timing : null;
      const on = shape ? ` (input: ${allExperiments(DOMAINS[ALGOS[cs.culprit].domain]).find((x) => x.id === shape).label.toLowerCase()})` : '';
      said = e?.data && `×${e.data.ratio.toFixed(2)} per doubling${on}: ${growthWord(e.data.cls).toLowerCase()}`;
      would = `${growthWord(shape ? F[`x:${shape}`] : F.growth).toLowerCase()} growth${on}`;
    }
    if (k === 'memory') {
      const v = e?.data && memoryVerdict(e.data);
      said = v && `${v.space}; ${v.depth}`;
      would = `${cs.herring && F.space === '1' ? 'extra space that stays flat as the input grows' : SPACE[F.space]}; ${DEPTH[F.depth]}`;
    }
    if (k === 'fingerprints') { said = e && fpSummary(F); would = fpSummary(F); }
    if (k === 'interrogation') {
      if (cs.experiments.length) said = cs.experiments.map((r) => `${experiments.find((x) => x.id === r.id).label}: ${r.data.cls}`).join(' · ');
      // the single most telling experiment
      let best = null, bestN = -1;
      for (const x of experiments) {
        const f = { [`x:${x.id}`]: F[`x:${x.id}`] };
        const n = cs.def.suspects.filter((s) => s !== cs.culprit && contradictions(FACTS[s], f).length).length;
        if (n > bestN) { best = x; bestN = n; }
      }
      would = `e.g. ${best.label.toLowerCase()} → ${F[`x:${best.id}`]}`;
    }
    if (e) out = ruledBy((step) => step.kind === k);
    return { k, n: i + 1, opened: !!e, said: said ?? would, would, out };
  });
}

export default function Report({ cs, struck, experiments, points, onNext }) {
  const culprit = ALGOS[cs.culprit];
  const rows = clueRows(cs, struck, experiments);
  const look = cs.def.lookalikes.filter((l) => l.id !== cs.culprit);
  const solved = cs.result === 'solved';
  return (
    <div className="ad-report">
      <div className="ad-report-sheet">
        <div className="ad-report-head">
          <div>
            <div className="ad-report-eyebrow">{solved ? 'CASE CLOSED' : 'COLD CASE'} · “{cs.def.title}”</div>
            <h2>The culprit: {culprit.name}</h2>
          </div>
          <div className="ad-report-score">
            <div className="ad-stars">{[1, 2, 3, 4, 5].map((s) => <i key={s} className={solved && s <= cs.stars ? 'on' : ''}>★</i>)}</div>
            <div>{solved ? `+${points}` : 'no points'} · {cs.clues} clue{cs.clues === 1 ? '' : 's'}{cs.wrong ? ` · ${cs.wrong} wrong` : ''}</div>
          </div>
        </div>
        <div className="ad-report-cols">
          <div>
            <div className="ad-report-h">How the evidence pointed</div>
            <ol className="ad-trail">
              {rows.map((r) => (
                <li key={r.k} className={r.opened ? 'open' : ''}>
                  <b>{r.n}</b>
                  <div>
                    <span className="ad-trail-k">{KIND_LABEL[r.k]}{r.opened ? '' : ' (not examined)'}</span>
                    <span className="ad-trail-s">{r.opened ? r.said : `would have shown: ${r.would}`}</span>
                    {r.out.length > 0 && <span className="ad-trail-out">ruled out {names(cs.def, r.out)}</span>}
                  </div>
                </li>
              ))}
            </ol>
            <p className="ad-insight">{cs.def.insight}</p>
          </div>
          <div>
            <div className="ad-report-h">The line-up</div>
            <table className="ad-cx">
              <thead><tr><th /><th>best</th><th>avg</th><th>worst</th><th>space</th><th>stable</th></tr></thead>
              <tbody>
                {[{ id: cs.culprit, why: 'the culprit' }, ...look].map((l) => {
                  const a = ALGOS[l.id];
                  return [
                    <tr key={l.id} className={`ad-cx-main${l.id === cs.culprit ? ' culprit' : ''}`}>
                      <th>{suspectName(cs.def, l.id)}</th>
                      <td>{a.cx.best}</td><td>{a.cx.avg}</td><td>{a.cx.worst}</td><td>{a.cx.space}</td><td>{a.cx.stable}</td>
                    </tr>,
                    <tr key={`${l.id}-why`} className={`ad-cx-why${l.id === cs.culprit ? ' culprit' : ''}`}>
                      <td colSpan={6}>{l.id === cs.culprit ? 'guilty as charged' : `why not: ${l.why}`}</td>
                    </tr>,
                  ];
                })}
              </tbody>
            </table>
            {cs.herring && (
              <p className="ad-herring">
                <b>The red herring{cs.opened.witness ? '' : ' (the witness would have said)'}:</b> “{cs.herring.text}” True of {culprit.name}, and just as true of {names(cs.def, cs.herring.alsoTrueOf)}. {cs.herring.why}
              </p>
            )}
          </div>
        </div>
        <button className="ad-report-foot" onClick={onNext}><kbd>Enter</kbd> next case · <kbd>Shift</kbd>+<kbd>Enter</kbd> end the shift</button>
      </div>
    </div>
  );
}
