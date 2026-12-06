/**
 * Pure game logic: case queues, progress, scoring, suspect matching and the
 * suspect board (which suspects the opened evidence has struck off).
 */
import { ALGOS, norm } from './algos/registry.js';
import { FACTS } from './algos/facts.js';
import { CASES, RANKS, casesForRank } from './cases.js';
import { contradictions } from './evidence/index.js';

export const SHIFT_LENGTH = 5;
export const MAX_STARS = 5;
export const MAX_WRONG = 3;
export const KINDS = ['witness', 'footage', 'timing', 'memory', 'fingerprints', 'interrogation'];
export const KIND_LABEL = {
  witness: 'Witness statement',
  footage: 'Security footage',
  timing: 'Timing lab',
  memory: 'Memory report',
  fingerprints: 'Fingerprints',
  interrogation: 'Interrogation',
};

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

/** Best stars per solved case id. */
export const loadSolved = () => store.get('ad_solved', {});
export function recordSolved(caseId, stars) {
  const s = loadSolved();
  if (!(s[caseId] >= stars)) s[caseId] = stars;
  store.set('ad_solved', s);
  return s;
}
export function rankProgress(solved) {
  return Object.fromEntries(RANKS.map((r) => {
    const list = casesForRank(r.id);
    return [r.id, { solved: list.filter((c) => solved[c.id]).length, total: list.length }];
  }));
}

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Next case id for a rank: a persisted shuffled queue, refilled only when every case has been seen. */
export function nextCaseId(rank, avoid) {
  const key = `ad_queue_${rank}`;
  let q = store.get(key, []).filter((id) => casesForRank(rank).some((c) => c.id === id));
  if (!q.length) {
    q = shuffled(casesForRank(rank).map((c) => c.id));
    if (q.length > 1 && q[0] === avoid) q.push(q.shift());
  }
  const id = q.shift();
  store.set(key, q);
  return id;
}

export const rankOf = (id) => RANKS.find((r) => r.id === id);
/** A suspect's name as this case's line-up shows it. */
export const suspectName = (def, id) => def.names?.[id] ?? ALGOS[id].name;
const namesOf = (def, id) => [suspectName(def, id), ALGOS[id].name, ...ALGOS[id].aliases];
export const multFor = (c) => rankOf(c.rank).mult;
export const pointsFor = (c, stars) => stars * 100 * multFor(c);

let fileNo = 0;
/** A fresh case instance. */
export function openCase(caseId) {
  const def = CASES.find((c) => c.id === caseId);
  const culprit = def.culprits ? def.culprits[Math.floor(Math.random() * def.culprits.length)] : def.culprit;
  // commissioner cases: one true line and one red herring (true as well, but it points at somebody else)
  const herring = def.witness ? def.witness.herrings[Math.floor(Math.random() * def.witness.herrings.length)] : null;
  const w = herring
    ? shuffled([def.witness.truths[Math.floor(Math.random() * def.witness.truths.length)], herring.text])
    : shuffled(ALGOS[culprit].witness).slice(0, 2);
  fileNo = (fileNo % 89) + 1;
  return {
    def, culprit, seed: Math.floor(Math.random() * 1e9), file: 10 + ((CASES.indexOf(def) * 7 + fileNo) % 90),
    witness: w, herring, witnessBy: pickWitness(),
    opened: {}, trail: [], experiments: [],
    stars: MAX_STARS, clues: 0, wrong: 0, result: null, accused: [],
  };
}
const WITNESSES = ['the night janitor', 'a retired compiler', 'Mrs. Hudson, landlady', 'an off-duty profiler', 'the debugger on shift', 'a nervous cache line', 'the garbage collector'];
const pickWitness = () => WITNESSES[Math.floor(Math.random() * WITNESSES.length)];

/** suspect id → the trail step that first struck it off (or null if still standing). */
export function board(cs) {
  const out = {};
  for (const s of cs.def.suspects) {
    if (s === cs.culprit) { out[s] = null; continue; }
    let hit = null;
    for (const step of cs.trail) {
      if (step.facts && contradictions(FACTS[s], step.facts).length) { hit = step; break; }
    }
    out[s] = hit;
  }
  return out;
}

/** Suspects matching typed text: prefix matches first, standing suspects before struck ones. */
export function suggest(cs, text, struck) {
  const q = norm(text);
  if (!q) return [];
  const rows = [];
  for (const id of cs.def.suspects) {
    const names = namesOf(cs.def, id).map(norm);
    const pre = names.some((n) => n.startsWith(q));
    const sub = q.length >= 2 && names.some((n) => n.includes(q));
    if (pre || sub) rows.push({ id, name: suspectName(cs.def, id), pre, out: !!struck[id] });
  }
  rows.sort((x, y) => (x.out - y.out) || (y.pre - x.pre) || x.name.localeCompare(y.name));
  return rows.slice(0, 6);
}

/** Exact name / alias lookup among this case's suspects. */
export function resolve(cs, text) {
  const q = norm(text);
  return cs.def.suspects.find((id) => namesOf(cs.def, id).some((n) => norm(n) === q)) ?? null;
}

export const starsAfterCost = (stars) => Math.max(1, stars - 1);
