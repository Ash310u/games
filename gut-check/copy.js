// The instruction shown before each event, and the name of its harder variant.
export function ask(ev) {
  const s = ev.spec;
  switch (ev.id) {
    case 'count':
      return s.drift
        ? 'The dots will not hold still. They flash for two and a half seconds, drifting and bouncing. How many were there?'
        : 'Dots will flash for two seconds. How many were there?';
    case 'track':
      return s.walls
        ? 'Watch the ball. Gravity is weak today and the side walls bounce it. When it disappears, mark where it will land.'
        : 'Watch the ball. When it disappears, mark where it will land.';
    case 'angle':
      return s.wind
        ? `Swing the line to exactly ${s.target}° counterclockwise from the dashed line. That is more than a full turn, so keep winding and watch the spiral.`
        : `Swing the line to exactly ${s.target}° counterclockwise from the dashed line.`;
    case 'tempo':
      return s.off
        ? `Tap along with the loud clicks. After ${s.sync} on-beat taps they stop. Then tap the quiet off-beats in between, ${s.solo} of them.`
        : `Tap along with the beat. After ${s.sync} on-beat taps it stops. Keep the same beat going for ${s.solo} more taps.`;
    default:
      return `Mark the exact point ${s.num}/${s.den} of the way from the ${s.from} end of the line.`;
  }
}

export function twist(ev) {
  const s = ev.spec;
  if (s.drift) return 'moving dots';
  if (s.walls) return 'bouncy walls';
  if (s.wind) return 'past a full turn';
  if (s.off) return 'off-beats';
  return null;
}

export function shareText(label, scores, events, url) {
  const bar = (n) => '█'.repeat(Math.round(n / 20)).padEnd(5, '░');
  const sum = scores.reduce((a, b) => a + b, 0);
  return [`Gut Check ${label} · ${sum}/500`, ...events.map((e, i) => `${bar(scores[i])} ${e.name} ${scores[i]}`), url].join('\n');
}
