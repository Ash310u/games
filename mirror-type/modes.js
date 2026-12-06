// Distortion modes. The whole strip is rotated in 3D (rx/ry/rz, degrees) so a
// mode change animates as a smooth flip; `word` is the per-word distortion.
export const MODES = {
  mirror: { label: 'MIRRORED', short: 'mirror', rx: 0, ry: 180, rz: 0, word: 'none' },
  upside: { label: 'UPSIDE DOWN', short: 'upside', rx: 0, ry: 0, rz: 180, word: 'none' },
  backwards: { label: 'BACKWARDS', short: 'backwards', rx: 0, ry: 0, rz: 0, word: 'rev' },
  flip: { label: 'FLIPPED', short: 'flipped', rx: 180, ry: 0, rz: 0, word: 'none' },
  mixed: { label: 'MIXED', short: 'mixed', rx: 0, ry: 0, rz: 0, word: 'mix' },
};
export const SEQ = ['mirror', 'upside', 'backwards', 'flip', 'mixed'];
export const SEG = 8; // words per mode

export const modeOf = (i) => SEQ[Math.floor(i / SEG) % SEQ.length];
export const segOf = (i) => Math.floor(i / SEG);

const MIX = ['mirror', 'upside', 'flip', 'rev'];
// Deterministic per-run random pick, so a word keeps its look across renders.
function mixKind(i, seed) {
  let h = (i * 2654435761 + seed) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return MIX[(h ^ (h >>> 13)) % MIX.length];
}

/** How word i is drawn while the strip is in `mode`. */
export function wordKind(i, mode, seed) {
  const w = MODES[mode].word;
  return w === 'mix' ? mixKind(i, seed) : w;
}

/** Kinds whose letters run right-to-left on screen. */
export const isReversed = (kind) => kind === 'rev' || kind === 'mirror' || kind === 'upside';

export const emptyModeStats = () =>
  Object.fromEntries(SEQ.map((m) => [m, { ok: 0, bad: 0, words: 0, wordsOk: 0 }]));
