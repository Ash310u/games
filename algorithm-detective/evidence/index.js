/**
 * Evidence dispatcher: one domain module per family of algorithms. Turns
 * measured evidence into "facts" (growth class, space class, fingerprint
 * values, experiment outcomes) that the suspect board compares.
 */
import { sortDomain } from './sort.js';
import { searchDomain, pairDomain } from './search.js';
import { graphDomain } from './graph.js';
import { knapDomain, strDpDomain } from './dp.js';
import { stringDomain } from './strings.js';
import { cacheDomain, dsDomain } from './cache.js';

export const DOMAINS = {
  sort: sortDomain,
  search: searchDomain,
  pairsum: pairDomain,
  graph: graphDomain,
  knap: knapDomain,
  strdp: strDpDomain,
  string: stringDomain,
  cache: cacheDomain,
  ds: dsDomain,
};

export const domainOf = (algo) => DOMAINS[algo.domain];

/** Every experiment a domain knows: the standard list plus the extra ones only harder cases offer. */
export const allExperiments = (d) => [...d.experiments, ...(d.extraExperiments ?? [])];

/** The experiments on offer in a case: its own list if it names one, else the domain's standard list. */
export function experimentsFor(def, d) {
  if (!def?.experiments) return d.experiments;
  const all = allExperiments(d);
  return def.experiments.map((id) => all.find((x) => x.id === id));
}

/** Options the labs get for a case (look-alike cases: gentler footage, labelled inputs, the case's timing shape). */
export const labOpts = (def) => (def?.rank === 'commissioner' ? { hard: true, shape: def.timing } : undefined);

/**
 * Every fact-bearing clue of a case as the suspect board sees it:
 * [{ id, label, keys }] where keys are the fact keys that clue reveals.
 * (Witness and footage reveal no facts.)
 */
export function clueUnits(def, d, sample) {
  const fp = Object.keys(sample).filter((k) => k.startsWith('fp:'));
  return [
    { id: 'timing', label: 'timing lab', keys: [def.timing && def.timing !== 'random' ? `x:${def.timing}` : 'growth'] },
    { id: 'memory', label: 'memory report', keys: ['space', 'depth'] },
    { id: 'fingerprints', label: 'fingerprints', keys: fp },
    ...experimentsFor(def, d).map((x) => ({ id: `x:${x.id}`, label: `experiment "${x.label}"`, keys: [`x:${x.id}`] })),
  ];
}

/** Facts revealed by one piece of evidence. */
export function factsFrom(kind, data, expId) {
  if (kind === 'timing') return { [data.factKey ?? 'growth']: data.cls };
  if (kind === 'memory') return { space: data.space, depth: data.depth };
  if (kind === 'fingerprints') return Object.fromEntries(data.map((f) => [`fp:${f.id}`, f.value]));
  if (kind === 'interrogation') return { [`x:${expId}`]: data.cls };
  return {};
}

/** Measure every fact for an algorithm (used by verify-cases.mjs). */
export function measureAll(algo) {
  const d = domainOf(algo);
  const facts = {
    ...factsFrom('timing', d.timing(algo)),
    ...factsFrom('memory', d.memory(algo)),
    ...factsFrom('fingerprints', d.fingerprints(algo)),
  };
  for (const x of allExperiments(d)) Object.assign(facts, factsFrom('interrogation', d.interrogate(algo, x.id), x.id));
  return facts;
}

/** Which of the given facts this suspect contradicts (fact keys). */
export function contradictions(suspectFacts, facts) {
  return Object.keys(facts).filter((k) => k in suspectFacts && suspectFacts[k] !== facts[k]);
}
