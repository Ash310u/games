import { total } from './score.js';

// Finished daily runs, kept in this browser. Only the first run of a day is recorded.
const KEY = 'games_gutcheck_runs';

export function loadRuns() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

/** Records a run unless that day already has one. Returns the run that counts. */
export function saveRun(no, scores) {
  const runs = loadRuns();
  if (!runs[no]) {
    runs[no] = { scores, total: total(scores), at: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(runs)); } catch { /* storage full or blocked */ }
  }
  return runs[no];
}
