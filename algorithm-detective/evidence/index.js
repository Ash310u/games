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

/** Facts revealed by one piece of evidence. */
export function factsFrom(kind, data, expId) {
  if (kind === 'timing') return { growth: data.cls };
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
  for (const x of d.experiments) Object.assign(facts, factsFrom('interrogation', d.interrogate(algo, x.id), x.id));
  return facts;
}

/** Which of the given facts this suspect contradicts (fact keys). */
export function contradictions(suspectFacts, facts) {
  return Object.keys(facts).filter((k) => k in suspectFacts && suspectFacts[k] !== facts[k]);
}
