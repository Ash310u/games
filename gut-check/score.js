// Each event scores 0 to 100 from how far off the answer was.
const fall = (err, zeroAt) => Math.round(100 * Math.max(0, 1 - err / zeroAt) ** 1.4);
const pct = (v) => `${(v * 100).toFixed(1)}% off`;

export function scoreCount(spec, guess) {
  const err = Math.abs(guess - spec.n) / spec.n;
  return { score: fall(err, 0.4), note: `there were ${spec.n} · you said ${guess}`, off: guess === spec.n ? 'exactly right' : pct(err) };
}

export function scoreTrack(spec, x, width) {
  const err = Math.abs(x - spec.land) / width;
  return { score: fall(err, 0.25), note: 'the dashed path shows where it went', off: pct(err) };
}

export function scoreAngle(spec, angle) {
  const err = Math.abs(angle - spec.target);
  return { score: fall(err, 30), note: `asked ${spec.target}° · you set ${angle.toFixed(1)}°`, off: `${err.toFixed(1)}° off` };
}

/** offsets: milliseconds early (-) or late (+) per expected beat, null for a missed one. */
export function scoreTempo(spec, offsets) {
  const beat = 60000 / spec.bpm, worst = beat * 0.25;
  const errs = offsets.map((o) => (o === null ? worst : Math.min(worst, Math.abs(o))));
  const mean = errs.reduce((a, b) => a + b, 0) / errs.length;
  const missed = offsets.filter((o) => o === null).length;
  return {
    score: fall(mean / beat, 0.25),
    note: missed ? `${missed} beat${missed > 1 ? 's' : ''} missed` : `${spec.bpm} beats a minute`,
    off: `${Math.round(mean)} ms off on average`,
  };
}

export function scoreSplit(spec, x, length) {
  const err = Math.abs(x - spec.x) / length;
  return { score: fall(err, 0.1), note: `the green tick is ${spec.num}/${spec.den} from the ${spec.from}`, off: pct(err) };
}

export const total = (scores) => scores.reduce((a, b) => a + b, 0);
