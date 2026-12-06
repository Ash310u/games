// Leitner boxes per item, kept in localStorage. Box 0 = new or just missed,
// MAX_BOX = mastered. A clean answer moves an item up one box, a miss sends it back to 0.
import { shuffle } from '../kit/index.js';

export const MAX_BOX = 4;
const KEY = 'shortcut-dojo_boxes_v1';

export function loadBoxes() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function saveBox(packId, itemId, box) {
  const all = loadBoxes();
  all[packId] = { ...all[packId], [itemId]: box };
  localStorage.setItem(KEY, JSON.stringify(all));
}

export const boxOf = (boxes, packId, itemId) => boxes[packId]?.[itemId] ?? 0;

/** Pack mastery as a whole percentage. */
export function masteryPct(boxes, pack) {
  const sum = pack.items.reduce((s, it) => s + boxOf(boxes, pack.id, it.id), 0);
  return Math.round((sum / (pack.items.length * MAX_BOX)) * 100);
}

/** Pick a session: lowest boxes first (random within a box), then shuffled. */
export function pickSession(pack, boxes, n) {
  const byBox = shuffle(pack.items).sort((a, b) => boxOf(boxes, pack.id, a.id) - boxOf(boxes, pack.id, b.id));
  return shuffle(byBox.slice(0, n));
}
